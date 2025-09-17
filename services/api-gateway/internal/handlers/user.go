package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/rs/zerolog"

	"api-gateway/internal/models"
)

// UserHandler manipula as rotas de usuário
type UserHandler struct {
	db        *sql.DB
	logger    *zerolog.Logger
	validator *validator.Validate
}

// NewUserHandler cria uma nova instância do handler de usuário
func NewUserHandler(db *sql.DB, logger *zerolog.Logger) *UserHandler {
	return &UserHandler{
		db:        db,
		logger:    logger,
		validator: validator.New(),
	}
}

// UpdateProfileRequest representa o payload para atualização de perfil
type UpdateProfileRequest struct {
	Name       *string    `json:"name" validate:"omitempty,min=2,max=100"`
	Phone      *string    `json:"phone" validate:"omitempty,max=20"`
	BirthDate  *time.Time `json:"birth_date"`
	Location   *string    `json:"location" validate:"omitempty,max=100"`
	Occupation *string    `json:"occupation" validate:"omitempty,max=100"`
	Bio        *string    `json:"bio" validate:"omitempty,max=500"`
	Website    *string    `json:"website" validate:"omitempty,url,max=255"`
	Avatar     *string    `json:"avatar" validate:"omitempty,url"`
}

// UserStats representa as estatísticas do usuário
type UserStats struct {
	TasksTotal     int `json:"tasks_total"`
	TasksCompleted int `json:"tasks_completed"`
	TasksPending   int `json:"tasks_pending"`
	NotesTotal     int `json:"notes_total"`
	GoalsTotal     int `json:"goals_total"`
	GoalsCompleted int `json:"goals_completed"`
	EventsTotal    int `json:"events_total"`
	JoinedDaysAgo  int `json:"joined_days_ago"`
}

// GetProfile obtém o perfil do usuário
func (h *UserHandler) GetProfile(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `
		SELECT id, name, email, avatar, phone, birth_date, location, occupation, bio, website, 
		       created_at, updated_at, last_active_at
		FROM users 
		WHERE id = $1
	`

	var user models.User
	err := h.db.QueryRow(query, userID).Scan(
		&user.ID, &user.Name, &user.Email, &user.Avatar, &user.Phone,
		&user.BirthDate, &user.Location, &user.Occupation, &user.Bio, &user.Website,
		&user.CreatedAt, &user.UpdatedAt, &user.LastActiveAt,
	)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to fetch user profile")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch user profile"})
		return
	}

	// Atualizar last_active_at
	updateQuery := `UPDATE users SET last_active_at = NOW() WHERE id = $1`
	h.db.Exec(updateQuery, userID)

	c.JSON(http.StatusOK, gin.H{"user": user})
}

// UpdateProfile atualiza o perfil do usuário
func (h *UserHandler) UpdateProfile(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload", "details": err.Error()})
		return
	}

	if err := h.validator.Struct(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Validation failed", "details": err.Error()})
		return
	}

	// Verificar se o usuário existe
	checkQuery := `SELECT id FROM users WHERE id = $1`
	var existingID string
	err := h.db.QueryRow(checkQuery, userID).Scan(&existingID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to check user existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{"updated_at = NOW()", "last_active_at = NOW()"}
	args := []interface{}{}
	argCount := 0

	if req.Name != nil {
		argCount++
		setParts = append(setParts, "name = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Name)
	}

	if req.Phone != nil {
		argCount++
		setParts = append(setParts, "phone = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Phone)
	}

	if req.BirthDate != nil {
		argCount++
		setParts = append(setParts, "birth_date = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.BirthDate)
	}

	if req.Location != nil {
		argCount++
		setParts = append(setParts, "location = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Location)
	}

	if req.Occupation != nil {
		argCount++
		setParts = append(setParts, "occupation = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Occupation)
	}

	if req.Bio != nil {
		argCount++
		setParts = append(setParts, "bio = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Bio)
	}

	if req.Website != nil {
		argCount++
		setParts = append(setParts, "website = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Website)
	}

	if req.Avatar != nil {
		argCount++
		setParts = append(setParts, "avatar = $"+fmt.Sprintf("%d", argCount))
		args = append(args, *req.Avatar)
	}

	argCount++
	whereClause := "WHERE id = $" + fmt.Sprintf("%d", argCount)
	args = append(args, userID)

	query := "UPDATE users SET " + strings.Join(setParts, ", ") + " " + whereClause +
		" RETURNING id, name, email, avatar, phone, birth_date, location, occupation, bio, website, created_at, updated_at, last_active_at"

	var updatedUser models.User
	err = h.db.QueryRow(query, args...).Scan(
		&updatedUser.ID, &updatedUser.Name, &updatedUser.Email, &updatedUser.Avatar,
		&updatedUser.Phone, &updatedUser.BirthDate, &updatedUser.Location, &updatedUser.Occupation,
		&updatedUser.Bio, &updatedUser.Website, &updatedUser.CreatedAt, &updatedUser.UpdatedAt,
		&updatedUser.LastActiveAt,
	)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to update user profile")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user profile"})
		return
	}

	h.logger.Info().Str("user_id", userID.(string)).Msg("User profile updated successfully")
	c.JSON(http.StatusOK, gin.H{"user": updatedUser})
}

// GetStats obtém as estatísticas do usuário
func (h *UserHandler) GetStats(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var stats UserStats

	// Buscar estatísticas de tarefas
	taskQuery := `
		SELECT 
			COUNT(*) as total,
			COUNT(CASE WHEN completed = true THEN 1 END) as completed,
			COUNT(CASE WHEN completed = false THEN 1 END) as pending
		FROM tasks 
		WHERE user_id = $1
	`
	h.db.QueryRow(taskQuery, userID).Scan(&stats.TasksTotal, &stats.TasksCompleted, &stats.TasksPending)

	// Buscar estatísticas de notas
	noteQuery := `SELECT COUNT(*) FROM notes WHERE user_id = $1`
	h.db.QueryRow(noteQuery, userID).Scan(&stats.NotesTotal)

	// Buscar estatísticas de metas (se a tabela existir)
	goalQuery := `
		SELECT 
			COUNT(*) as total,
			COUNT(CASE WHEN completed = true THEN 1 END) as completed
		FROM goals 
		WHERE user_id = $1
	`
	err := h.db.QueryRow(goalQuery, userID).Scan(&stats.GoalsTotal, &stats.GoalsCompleted)
	if err != nil {
		// Se a tabela goals não existir ainda, definir como 0
		stats.GoalsTotal = 0
		stats.GoalsCompleted = 0
	}

	// Buscar estatísticas de eventos (se a tabela existir)
	eventQuery := `SELECT COUNT(*) FROM events WHERE user_id = $1`
	err = h.db.QueryRow(eventQuery, userID).Scan(&stats.EventsTotal)
	if err != nil {
		stats.EventsTotal = 0
	}

	// Calcular dias desde o registro
	joinQuery := `SELECT EXTRACT(EPOCH FROM (NOW() - created_at))/86400 FROM users WHERE id = $1`
	var daysFloat float64
	h.db.QueryRow(joinQuery, userID).Scan(&daysFloat)
	stats.JoinedDaysAgo = int(daysFloat)

	c.JSON(http.StatusOK, gin.H{"stats": stats})
} 