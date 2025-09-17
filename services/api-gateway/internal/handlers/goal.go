package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog/log"
)

type GoalHandler struct {
	db *sql.DB
}

func NewGoalHandler(db *sql.DB) *GoalHandler {
	return &GoalHandler{db: db}
}

// Goal representa uma meta
type Goal struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	Title       string    `json:"title"`
	Description *string   `json:"description"`
	Target      float64   `json:"target"`
	Current     float64   `json:"current"`
	Unit        string    `json:"unit"`
	Category    string    `json:"category"`
	Priority    string    `json:"priority"`
	Completed   bool      `json:"completed"`
	Progress    float64   `json:"progress"` // Percentual calculado (current/target * 100)
	DueDate     *string   `json:"due_date"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CreateGoalRequest representa a estrutura para criar uma meta
type CreateGoalRequest struct {
	Title       string  `json:"title" binding:"required,max=200"`
	Description *string `json:"description"`
	Target      float64 `json:"target" binding:"required,gt=0"`
	Current     float64 `json:"current,omitempty"`
	Unit        string  `json:"unit" binding:"required,max=20"`
	Category    string  `json:"category" binding:"required,max=50"`
	Priority    string  `json:"priority" binding:"omitempty,oneof=LOW MEDIUM HIGH CRITICAL"`
	DueDate     *string `json:"due_date"`
}

// UpdateGoalRequest representa a estrutura para atualizar uma meta
type UpdateGoalRequest struct {
	Title       *string  `json:"title,omitempty" binding:"omitempty,max=200"`
	Description *string  `json:"description,omitempty"`
	Target      *float64 `json:"target,omitempty" binding:"omitempty,gt=0"`
	Current     *float64 `json:"current,omitempty" binding:"omitempty,gte=0"`
	Unit        *string  `json:"unit,omitempty" binding:"omitempty,max=20"`
	Category    *string  `json:"category,omitempty" binding:"omitempty,max=50"`
	Priority    *string  `json:"priority,omitempty" binding:"omitempty,oneof=LOW MEDIUM HIGH CRITICAL"`
	Completed   *bool    `json:"completed,omitempty"`
	DueDate     *string  `json:"due_date,omitempty"`
}

// CreateGoal cria uma nova meta
func (h *GoalHandler) CreateGoal(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateGoalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind goal creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Definir valores padrão
	if req.Priority == "" {
		req.Priority = "MEDIUM"
	}
	if req.Current == 0 {
		req.Current = 0
	}

	goal := &Goal{
		ID:          uuid.New().String(),
		UserID:      userID.(string),
		Title:       req.Title,
		Description: req.Description,
		Target:      req.Target,
		Current:     req.Current,
		Unit:        req.Unit,
		Category:    req.Category,
		Priority:    req.Priority,
		Completed:   false,
		DueDate:     req.DueDate,
	}

	// Calcular progresso
	goal.Progress = (goal.Current / goal.Target) * 100

	query := `
		INSERT INTO goals (id, user_id, title, description, target, current, unit, category, priority, completed, due_date)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING created_at, updated_at`

	var dueDate interface{}
	if goal.DueDate != nil && *goal.DueDate != "" {
		dueDate = *goal.DueDate
	}

	err := h.db.QueryRow(query,
		goal.ID, goal.UserID, goal.Title, goal.Description,
		goal.Target, goal.Current, goal.Unit, goal.Category,
		goal.Priority, goal.Completed, dueDate).Scan(&goal.CreatedAt, &goal.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create goal")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar meta"})
		return
	}

	log.Info().
		Str("goal_id", goal.ID).
		Str("user_id", goal.UserID).
		Str("title", goal.Title).
		Msg("Goal created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": goal})
}

// GetGoals recupera todas as metas do usuário
func (h *GoalHandler) GetGoals(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Parâmetros de consulta opcionais
	category := c.Query("category")
	priority := c.Query("priority")
	completed := c.Query("completed")

	query := `
		SELECT id, user_id, title, description, target, current, unit, 
		       category, priority, completed, due_date, created_at, updated_at
		FROM goals 
		WHERE user_id = $1`
	
	var args []interface{}
	args = append(args, userID)
	argIndex := 2

	if category != "" {
		query += " AND category = $" + strconv.Itoa(argIndex)
		args = append(args, category)
		argIndex++
	}

	if priority != "" {
		query += " AND priority = $" + strconv.Itoa(argIndex)
		args = append(args, priority)
		argIndex++
	}

	if completed != "" {
		isCompleted := completed == "true"
		query += " AND completed = $" + strconv.Itoa(argIndex)
		args = append(args, isCompleted)
	}

	query += " ORDER BY created_at DESC"

	rows, err := h.db.Query(query, args...)
	if err != nil {
		log.Error().Err(err).Msg("Failed to query goals")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar metas"})
		return
	}
	defer rows.Close()

	var goals []Goal
	for rows.Next() {
		var goal Goal
		var description, dueDate sql.NullString

		err := rows.Scan(
			&goal.ID, &goal.UserID, &goal.Title, &description,
			&goal.Target, &goal.Current, &goal.Unit, &goal.Category,
			&goal.Priority, &goal.Completed, &dueDate,
			&goal.CreatedAt, &goal.UpdatedAt)

		if err != nil {
			log.Error().Err(err).Msg("Failed to scan goal")
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar metas"})
			return
		}

		if description.Valid {
			goal.Description = &description.String
		}
		if dueDate.Valid {
			goal.DueDate = &dueDate.String
		}

		// Calcular progresso
		goal.Progress = (goal.Current / goal.Target) * 100

		goals = append(goals, goal)
	}

	c.JSON(http.StatusOK, gin.H{"data": goals})
}

// GetGoal recupera uma meta específica
func (h *GoalHandler) GetGoal(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	goalID := c.Param("id")
	if goalID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da meta é obrigatório"})
		return
	}

	query := `
		SELECT id, user_id, title, description, target, current, unit,
		       category, priority, completed, due_date, created_at, updated_at
		FROM goals 
		WHERE id = $1 AND user_id = $2`

	var goal Goal
	var description, dueDate sql.NullString

	err := h.db.QueryRow(query, goalID, userID).Scan(
		&goal.ID, &goal.UserID, &goal.Title, &description,
		&goal.Target, &goal.Current, &goal.Unit, &goal.Category,
		&goal.Priority, &goal.Completed, &dueDate,
		&goal.CreatedAt, &goal.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Meta não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to get goal")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar meta"})
		return
	}

	if description.Valid {
		goal.Description = &description.String
	}
	if dueDate.Valid {
		goal.DueDate = &dueDate.String
	}

	// Calcular progresso
	goal.Progress = (goal.Current / goal.Target) * 100

	c.JSON(http.StatusOK, gin.H{"data": goal})
}

// UpdateGoal atualiza uma meta existente
func (h *GoalHandler) UpdateGoal(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	goalID := c.Param("id")
	if goalID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da meta é obrigatório"})
		return
	}

	var req UpdateGoalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind goal update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Verificar se a meta existe e pertence ao usuário
	var exists_check int
	checkQuery := "SELECT 1 FROM goals WHERE id = $1 AND user_id = $2"
	err := h.db.QueryRow(checkQuery, goalID, userID).Scan(&exists_check)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Meta não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to check goal existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar meta"})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{}
	args := []interface{}{}
	argIndex := 1

	if req.Title != nil {
		setParts = append(setParts, "title = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Title)
		argIndex++
	}
	if req.Description != nil {
		setParts = append(setParts, "description = $"+strconv.Itoa(argIndex))
		args = append(args, req.Description)
		argIndex++
	}
	if req.Target != nil {
		setParts = append(setParts, "target = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Target)
		argIndex++
	}
	if req.Current != nil {
		setParts = append(setParts, "current = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Current)
		argIndex++
	}
	if req.Unit != nil {
		setParts = append(setParts, "unit = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Unit)
		argIndex++
	}
	if req.Category != nil {
		setParts = append(setParts, "category = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Category)
		argIndex++
	}
	if req.Priority != nil {
		setParts = append(setParts, "priority = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Priority)
		argIndex++
	}
	if req.Completed != nil {
		setParts = append(setParts, "completed = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Completed)
		argIndex++
	}
	if req.DueDate != nil {
		setParts = append(setParts, "due_date = $"+strconv.Itoa(argIndex))
		args = append(args, req.DueDate)
		argIndex++
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	// Adicionar updated_at
	setParts = append(setParts, "updated_at = NOW()")

	// Adicionar WHERE clause
	args = append(args, goalID, userID)
	whereClause := " WHERE id = $" + strconv.Itoa(argIndex) + " AND user_id = $" + strconv.Itoa(argIndex+1)

	query := "UPDATE goals SET " + string(setParts[0])
	for i := 1; i < len(setParts); i++ {
		query += ", " + setParts[i]
	}
	query += whereClause + " RETURNING id, user_id, title, description, target, current, unit, category, priority, completed, due_date, created_at, updated_at"

	var goal Goal
	var description, dueDate sql.NullString

	err = h.db.QueryRow(query, args...).Scan(
		&goal.ID, &goal.UserID, &goal.Title, &description,
		&goal.Target, &goal.Current, &goal.Unit, &goal.Category,
		&goal.Priority, &goal.Completed, &dueDate,
		&goal.CreatedAt, &goal.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to update goal")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar meta"})
		return
	}

	if description.Valid {
		goal.Description = &description.String
	}
	if dueDate.Valid {
		goal.DueDate = &dueDate.String
	}

	// Calcular progresso
	goal.Progress = (goal.Current / goal.Target) * 100

	log.Info().
		Str("goal_id", goal.ID).
		Str("user_id", goal.UserID).
		Msg("Goal updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": goal})
}

// DeleteGoal exclui uma meta
func (h *GoalHandler) DeleteGoal(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	goalID := c.Param("id")
	if goalID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da meta é obrigatório"})
		return
	}

	query := "DELETE FROM goals WHERE id = $1 AND user_id = $2"
	result, err := h.db.Exec(query, goalID, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to delete goal")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao excluir meta"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Error().Err(err).Msg("Failed to get rows affected")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}

	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Meta não encontrada"})
		return
	}

	log.Info().
		Str("goal_id", goalID).
		Str("user_id", userID.(string)).
		Msg("Goal deleted successfully")

	c.JSON(http.StatusOK, gin.H{"message": "Meta excluída com sucesso"})
}

// UpdateProgress atualiza apenas o progresso da meta
func (h *GoalHandler) UpdateProgress(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	goalID := c.Param("id")
	if goalID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da meta é obrigatório"})
		return
	}

	var req struct {
		Current float64 `json:"current" binding:"required,gte=0"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind progress update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Atualizar progresso e verificar se a meta foi completada
	query := `
		UPDATE goals 
		SET current = $1, 
		    completed = (current >= target),
		    updated_at = NOW()
		WHERE id = $2 AND user_id = $3
		RETURNING id, user_id, title, description, target, current, unit, 
		          category, priority, completed, due_date, created_at, updated_at`

	var goal Goal
	var description, dueDate sql.NullString

	err := h.db.QueryRow(query, req.Current, goalID, userID).Scan(
		&goal.ID, &goal.UserID, &goal.Title, &description,
		&goal.Target, &goal.Current, &goal.Unit, &goal.Category,
		&goal.Priority, &goal.Completed, &dueDate,
		&goal.CreatedAt, &goal.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Meta não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to update goal progress")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar progresso"})
		return
	}

	if description.Valid {
		goal.Description = &description.String
	}
	if dueDate.Valid {
		goal.DueDate = &dueDate.String
	}

	// Calcular progresso
	goal.Progress = (goal.Current / goal.Target) * 100

	log.Info().
		Str("goal_id", goal.ID).
		Str("user_id", goal.UserID).
		Float64("new_progress", goal.Progress).
		Bool("completed", goal.Completed).
		Msg("Goal progress updated successfully")

	c.JSON(http.StatusOK, gin.H{
		"data": goal,
		"message": "Progresso atualizado com sucesso",
	})
} 