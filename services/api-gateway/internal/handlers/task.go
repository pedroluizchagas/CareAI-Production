package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/rs/zerolog"

	"api-gateway/internal/models"
)

// TaskHandler manipula as rotas de tarefas
type TaskHandler struct {
	db        *sql.DB
	logger    *zerolog.Logger
	validator *validator.Validate
}

// NewTaskHandler cria uma nova instância do handler de tarefas
func NewTaskHandler(db *sql.DB, logger *zerolog.Logger) *TaskHandler {
	return &TaskHandler{
		db:        db,
		logger:    logger,
		validator: validator.New(),
	}
}

// CreateTaskRequest representa o payload para criação de tarefa
type CreateTaskRequest struct {
	Title       string `json:"title" validate:"required,min=1,max=200"`
	Description string `json:"description" validate:"max=1000"`
	Priority    string `json:"priority" validate:"oneof=LOW MEDIUM HIGH CRITICAL"`
	Category    string `json:"category" validate:"required,min=1,max=50"`
	DueDate     *time.Time `json:"due_date"`
}

// UpdateTaskRequest representa o payload para atualização de tarefa
type UpdateTaskRequest struct {
	Title       *string    `json:"title" validate:"omitempty,min=1,max=200"`
	Description *string    `json:"description" validate:"omitempty,max=1000"`
	Priority    *string    `json:"priority" validate:"omitempty,oneof=LOW MEDIUM HIGH CRITICAL"`
	Category    *string    `json:"category" validate:"omitempty,min=1,max=50"`
	Completed   *bool      `json:"completed"`
	DueDate     *time.Time `json:"due_date"`
}

// CreateTask cria uma nova tarefa
func (h *TaskHandler) CreateTask(c *gin.Context) {
	var req CreateTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		h.logger.Warn().Err(err).Msg("Invalid request payload")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload", "details": err.Error()})
		return
	}

	// Validar dados
	if err := h.validator.Struct(req); err != nil {
		h.logger.Warn().Err(err).Msg("Validation failed")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Validation failed", "details": err.Error()})
		return
	}

	// Obter user_id do contexto JWT (implementado pelo middleware de auth)
	userID, exists := c.Get("user_id")
	if !exists {
		h.logger.Error().Msg("User ID not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Definir prioridade padrão se não informada
	priority := req.Priority
	if priority == "" {
		priority = "MEDIUM"
	}

	// Inserir tarefa no banco
	query := `
		INSERT INTO tasks (id, user_id, title, description, priority, category, due_date, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
		RETURNING id, created_at, updated_at
	`

	taskID := uuid.New().String()
	var createdAt, updatedAt time.Time

	err := h.db.QueryRow(query, taskID, userID, req.Title, req.Description, priority, req.Category, req.DueDate).
		Scan(&taskID, &createdAt, &updatedAt)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create task")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create task"})
		return
	}

	// Retornar tarefa criada
	task := models.Task{
		ID:          taskID,
		UserID:      userID.(string),
		Title:       req.Title,
		Description: req.Description,
		Priority:    priority,
		Category:    req.Category,
		Completed:   false,
		DueDate:     req.DueDate,
		CreatedAt:   createdAt,
		UpdatedAt:   updatedAt,
	}

	h.logger.Info().Str("task_id", taskID).Str("user_id", userID.(string)).Msg("Task created successfully")
	c.JSON(http.StatusCreated, gin.H{"task": task})
}

// GetTasks lista todas as tarefas do usuário
func (h *TaskHandler) GetTasks(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Parâmetros de query
	completed := c.Query("completed")
	category := c.Query("category")
	priority := c.Query("priority")
	limit := c.DefaultQuery("limit", "50")
	offset := c.DefaultQuery("offset", "0")

	// Converter limit e offset para integers
	limitInt, _ := strconv.Atoi(limit)
	offsetInt, _ := strconv.Atoi(offset)

	// Construir query dinamicamente
	query := `
		SELECT id, user_id, title, description, priority, category, completed, due_date, created_at, updated_at
		FROM tasks
		WHERE user_id = $1
	`
	args := []interface{}{userID}
	argCount := 1

	if completed != "" {
		argCount++
		completedBool, _ := strconv.ParseBool(completed)
		query += " AND completed = $" + strconv.Itoa(argCount)
		args = append(args, completedBool)
	}

	if category != "" {
		argCount++
		query += " AND category = $" + strconv.Itoa(argCount)
		args = append(args, category)
	}

	if priority != "" {
		argCount++
		query += " AND priority = $" + strconv.Itoa(argCount)
		args = append(args, priority)
	}

	query += " ORDER BY created_at DESC LIMIT $" + strconv.Itoa(argCount+1) + " OFFSET $" + strconv.Itoa(argCount+2)
	args = append(args, limitInt, offsetInt)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to fetch tasks")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tasks"})
		return
	}
	defer rows.Close()

	var tasks []models.Task
	for rows.Next() {
		var task models.Task
		err := rows.Scan(
			&task.ID, &task.UserID, &task.Title, &task.Description, 
			&task.Priority, &task.Category, &task.Completed, &task.DueDate,
			&task.CreatedAt, &task.UpdatedAt,
		)
		if err != nil {
			h.logger.Error().Err(err).Msg("Failed to scan task")
			continue
		}
		tasks = append(tasks, task)
	}

	// Contar total de tarefas para paginação
	countQuery := `SELECT COUNT(*) FROM tasks WHERE user_id = $1`
	var total int
	h.db.QueryRow(countQuery, userID).Scan(&total)

	c.JSON(http.StatusOK, gin.H{
		"tasks": tasks,
		"pagination": gin.H{
			"total":  total,
			"limit":  limitInt,
			"offset": offsetInt,
		},
	})
}

// GetTask obtém uma tarefa específica
func (h *TaskHandler) GetTask(c *gin.Context) {
	taskID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `
		SELECT id, user_id, title, description, priority, category, completed, due_date, created_at, updated_at
		FROM tasks
		WHERE id = $1 AND user_id = $2
	`

	var task models.Task
	err := h.db.QueryRow(query, taskID, userID).Scan(
		&task.ID, &task.UserID, &task.Title, &task.Description,
		&task.Priority, &task.Category, &task.Completed, &task.DueDate,
		&task.CreatedAt, &task.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to fetch task")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch task"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"task": task})
}

// UpdateTask atualiza uma tarefa existente
func (h *TaskHandler) UpdateTask(c *gin.Context) {
	taskID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req UpdateTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload", "details": err.Error()})
		return
	}

	if err := h.validator.Struct(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Validation failed", "details": err.Error()})
		return
	}

	// Verificar se a tarefa existe e pertence ao usuário
	checkQuery := `SELECT id FROM tasks WHERE id = $1 AND user_id = $2`
	var existingID string
	err := h.db.QueryRow(checkQuery, taskID, userID).Scan(&existingID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to check task existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{}
	args := []interface{}{}
	argCount := 0

	if req.Title != nil {
		argCount++
		setParts = append(setParts, "title = $"+strconv.Itoa(argCount))
		args = append(args, *req.Title)
	}

	if req.Description != nil {
		argCount++
		setParts = append(setParts, "description = $"+strconv.Itoa(argCount))
		args = append(args, *req.Description)
	}

	if req.Priority != nil {
		argCount++
		setParts = append(setParts, "priority = $"+strconv.Itoa(argCount))
		args = append(args, *req.Priority)
	}

	if req.Category != nil {
		argCount++
		setParts = append(setParts, "category = $"+strconv.Itoa(argCount))
		args = append(args, *req.Category)
	}

	if req.Completed != nil {
		argCount++
		setParts = append(setParts, "completed = $"+strconv.Itoa(argCount))
		args = append(args, *req.Completed)
	}

	if req.DueDate != nil {
		argCount++
		setParts = append(setParts, "due_date = $"+strconv.Itoa(argCount))
		args = append(args, *req.DueDate)
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No fields to update"})
		return
	}

	// Adicionar updated_at e WHERE clause
	argCount++
	setParts = append(setParts, "updated_at = $"+strconv.Itoa(argCount))
	args = append(args, time.Now())

	argCount++
	whereClause := "WHERE id = $" + strconv.Itoa(argCount)
	args = append(args, taskID)

	argCount++
	whereClause += " AND user_id = $" + strconv.Itoa(argCount)
	args = append(args, userID)

	query := "UPDATE tasks SET " + strings.Join(setParts, ", ") + " " + whereClause +
		" RETURNING id, user_id, title, description, priority, category, completed, due_date, created_at, updated_at"

	var updatedTask models.Task
	err = h.db.QueryRow(query, args...).Scan(
		&updatedTask.ID, &updatedTask.UserID, &updatedTask.Title, &updatedTask.Description,
		&updatedTask.Priority, &updatedTask.Category, &updatedTask.Completed, &updatedTask.DueDate,
		&updatedTask.CreatedAt, &updatedTask.UpdatedAt,
	)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to update task")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task"})
		return
	}

	h.logger.Info().Str("task_id", taskID).Msg("Task updated successfully")
	c.JSON(http.StatusOK, gin.H{"task": updatedTask})
}

// DeleteTask remove uma tarefa
func (h *TaskHandler) DeleteTask(c *gin.Context) {
	taskID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `DELETE FROM tasks WHERE id = $1 AND user_id = $2`
	result, err := h.db.Exec(query, taskID, userID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to delete task")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}

	h.logger.Info().Str("task_id", taskID).Msg("Task deleted successfully")
	c.JSON(http.StatusOK, gin.H{"message": "Task deleted successfully"})
}

// ToggleComplete alterna o status de completude da tarefa
func (h *TaskHandler) ToggleComplete(c *gin.Context) {
	taskID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `
		UPDATE tasks 
		SET completed = NOT completed, updated_at = NOW()
		WHERE id = $1 AND user_id = $2
		RETURNING id, user_id, title, description, priority, category, completed, due_date, created_at, updated_at
	`

	var task models.Task
	err := h.db.QueryRow(query, taskID, userID).Scan(
		&task.ID, &task.UserID, &task.Title, &task.Description,
		&task.Priority, &task.Category, &task.Completed, &task.DueDate,
		&task.CreatedAt, &task.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to toggle task completion")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to toggle task completion"})
		return
	}

	h.logger.Info().Str("task_id", taskID).Bool("completed", task.Completed).Msg("Task completion toggled")
	c.JSON(http.StatusOK, gin.H{"task": task})
} 