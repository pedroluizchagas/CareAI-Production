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
	"github.com/lib/pq"
	"github.com/rs/zerolog"

	"api-gateway/internal/models"
)

// NoteHandler manipula as rotas de notas
type NoteHandler struct {
	db        *sql.DB
	logger    *zerolog.Logger
	validator *validator.Validate
}

// NewNoteHandler cria uma nova instância do handler de notas
func NewNoteHandler(db *sql.DB, logger *zerolog.Logger) *NoteHandler {
	return &NoteHandler{
		db:        db,
		logger:    logger,
		validator: validator.New(),
	}
}

// CreateNoteRequest representa o payload para criação de nota
type CreateNoteRequest struct {
	Title    string   `json:"title" validate:"required,min=1,max=200"`
	Content  string   `json:"content" validate:"max=5000"`
	Category string   `json:"category" validate:"required,min=1,max=50"`
	Tags     []string `json:"tags"`
}

// UpdateNoteRequest representa o payload para atualização de nota
type UpdateNoteRequest struct {
	Title    *string   `json:"title" validate:"omitempty,min=1,max=200"`
	Content  *string   `json:"content" validate:"omitempty,max=5000"`
	Category *string   `json:"category" validate:"omitempty,min=1,max=50"`
	Tags     *[]string `json:"tags"`
	Favorite *bool     `json:"favorite"`
}

// CreateNote cria uma nova nota
func (h *NoteHandler) CreateNote(c *gin.Context) {
	var req CreateNoteRequest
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

	// Obter user_id do contexto JWT
	userID, exists := c.Get("user_id")
	if !exists {
		h.logger.Error().Msg("User ID not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Preparar tags (converter slice para array PostgreSQL)
	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}

	// Inserir nota no banco
	query := `
		INSERT INTO notes (id, user_id, title, content, category, tags, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
		RETURNING id, created_at, updated_at
	`

	noteID := uuid.New().String()
	var createdAt, updatedAt time.Time

	err := h.db.QueryRow(query, noteID, userID, req.Title, req.Content, req.Category, pq.Array(tags)).
		Scan(&noteID, &createdAt, &updatedAt)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create note")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create note"})
		return
	}

	// Retornar nota criada
	note := models.Note{
		ID:        noteID,
		UserID:    userID.(string),
		Title:     req.Title,
		Content:   req.Content,
		Category:  req.Category,
		Tags:      tags,
		Favorite:  false,
		CreatedAt: createdAt,
		UpdatedAt: updatedAt,
	}

	h.logger.Info().Str("note_id", noteID).Str("user_id", userID.(string)).Msg("Note created successfully")
	c.JSON(http.StatusCreated, gin.H{"note": note})
}

// GetNotes lista todas as notas do usuário
func (h *NoteHandler) GetNotes(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Parâmetros de query
	category := c.Query("category")
	favorite := c.Query("favorite")
	search := c.Query("search")
	limit := c.DefaultQuery("limit", "50")
	offset := c.DefaultQuery("offset", "0")

	// Converter limit e offset para integers
	limitInt, _ := strconv.Atoi(limit)
	offsetInt, _ := strconv.Atoi(offset)

	// Construir query dinamicamente
	query := `
		SELECT id, user_id, title, content, category, tags, favorite, created_at, updated_at
		FROM notes
		WHERE user_id = $1
	`
	args := []interface{}{userID}
	argCount := 1

	if category != "" {
		argCount++
		query += " AND category = $" + strconv.Itoa(argCount)
		args = append(args, category)
	}

	if favorite != "" {
		argCount++
		favoriteBool, _ := strconv.ParseBool(favorite)
		query += " AND favorite = $" + strconv.Itoa(argCount)
		args = append(args, favoriteBool)
	}

	if search != "" {
		argCount++
		query += " AND (title ILIKE $" + strconv.Itoa(argCount) + " OR content ILIKE $" + strconv.Itoa(argCount) + ")"
		args = append(args, "%"+search+"%")
	}

	query += " ORDER BY created_at DESC LIMIT $" + strconv.Itoa(argCount+1) + " OFFSET $" + strconv.Itoa(argCount+2)
	args = append(args, limitInt, offsetInt)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to fetch notes")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch notes"})
		return
	}
	defer rows.Close()

	var notes []models.Note
	for rows.Next() {
		var note models.Note
		var tags pq.StringArray
		
		err := rows.Scan(
			&note.ID, &note.UserID, &note.Title, &note.Content,
			&note.Category, &tags, &note.Favorite,
			&note.CreatedAt, &note.UpdatedAt,
		)
		if err != nil {
			h.logger.Error().Err(err).Msg("Failed to scan note")
			continue
		}
		
		note.Tags = []string(tags)
		notes = append(notes, note)
	}

	// Contar total de notas para paginação
	countQuery := `SELECT COUNT(*) FROM notes WHERE user_id = $1`
	countArgs := []interface{}{userID}
	
	if category != "" {
		countQuery += " AND category = $2"
		countArgs = append(countArgs, category)
	}
	
	var total int
	h.db.QueryRow(countQuery, countArgs...).Scan(&total)

	c.JSON(http.StatusOK, gin.H{
		"notes": notes,
		"pagination": gin.H{
			"total":  total,
			"limit":  limitInt,
			"offset": offsetInt,
		},
	})
}

// GetNote obtém uma nota específica
func (h *NoteHandler) GetNote(c *gin.Context) {
	noteID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `
		SELECT id, user_id, title, content, category, tags, favorite, created_at, updated_at
		FROM notes
		WHERE id = $1 AND user_id = $2
	`

	var note models.Note
	var tags pq.StringArray
	
	err := h.db.QueryRow(query, noteID, userID).Scan(
		&note.ID, &note.UserID, &note.Title, &note.Content,
		&note.Category, &tags, &note.Favorite,
		&note.CreatedAt, &note.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Note not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to fetch note")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch note"})
		return
	}

	note.Tags = []string(tags)
	c.JSON(http.StatusOK, gin.H{"note": note})
}

// UpdateNote atualiza uma nota existente
func (h *NoteHandler) UpdateNote(c *gin.Context) {
	noteID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req UpdateNoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload", "details": err.Error()})
		return
	}

	if err := h.validator.Struct(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Validation failed", "details": err.Error()})
		return
	}

	// Verificar se a nota existe e pertence ao usuário
	checkQuery := `SELECT id FROM notes WHERE id = $1 AND user_id = $2`
	var existingID string
	err := h.db.QueryRow(checkQuery, noteID, userID).Scan(&existingID)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Note not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to check note existence")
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

	if req.Content != nil {
		argCount++
		setParts = append(setParts, "content = $"+strconv.Itoa(argCount))
		args = append(args, *req.Content)
	}

	if req.Category != nil {
		argCount++
		setParts = append(setParts, "category = $"+strconv.Itoa(argCount))
		args = append(args, *req.Category)
	}

	if req.Tags != nil {
		argCount++
		setParts = append(setParts, "tags = $"+strconv.Itoa(argCount))
		args = append(args, pq.Array(*req.Tags))
	}

	if req.Favorite != nil {
		argCount++
		setParts = append(setParts, "favorite = $"+strconv.Itoa(argCount))
		args = append(args, *req.Favorite)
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
	args = append(args, noteID)

	argCount++
	whereClause += " AND user_id = $" + strconv.Itoa(argCount)
	args = append(args, userID)

	query := "UPDATE notes SET " + strings.Join(setParts, ", ") + " " + whereClause +
		" RETURNING id, user_id, title, content, category, tags, favorite, created_at, updated_at"

	var updatedNote models.Note
	var tags pq.StringArray
	
	err = h.db.QueryRow(query, args...).Scan(
		&updatedNote.ID, &updatedNote.UserID, &updatedNote.Title, &updatedNote.Content,
		&updatedNote.Category, &tags, &updatedNote.Favorite,
		&updatedNote.CreatedAt, &updatedNote.UpdatedAt,
	)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to update note")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update note"})
		return
	}

	updatedNote.Tags = []string(tags)

	h.logger.Info().Str("note_id", noteID).Msg("Note updated successfully")
	c.JSON(http.StatusOK, gin.H{"note": updatedNote})
}

// DeleteNote remove uma nota
func (h *NoteHandler) DeleteNote(c *gin.Context) {
	noteID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `DELETE FROM notes WHERE id = $1 AND user_id = $2`
	result, err := h.db.Exec(query, noteID, userID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to delete note")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete note"})
		return
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Note not found"})
		return
	}

	h.logger.Info().Str("note_id", noteID).Msg("Note deleted successfully")
	c.JSON(http.StatusOK, gin.H{"message": "Note deleted successfully"})
}

// ToggleFavorite alterna o status de favorito da nota
func (h *NoteHandler) ToggleFavorite(c *gin.Context) {
	noteID := c.Param("id")
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	query := `
		UPDATE notes 
		SET favorite = NOT favorite, updated_at = NOW()
		WHERE id = $1 AND user_id = $2
		RETURNING id, user_id, title, content, category, tags, favorite, created_at, updated_at
	`

	var note models.Note
	var tags pq.StringArray
	
	err := h.db.QueryRow(query, noteID, userID).Scan(
		&note.ID, &note.UserID, &note.Title, &note.Content,
		&note.Category, &tags, &note.Favorite,
		&note.CreatedAt, &note.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Note not found"})
		return
	}
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to toggle note favorite")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to toggle note favorite"})
		return
	}

	note.Tags = []string(tags)

	h.logger.Info().Str("note_id", noteID).Bool("favorite", note.Favorite).Msg("Note favorite status toggled")
	c.JSON(http.StatusOK, gin.H{"note": note})
} 