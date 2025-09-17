package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
	"github.com/rs/zerolog/log"
)

type EventHandler struct {
	db *sql.DB
}

func NewEventHandler(db *sql.DB) *EventHandler {
	return &EventHandler{db: db}
}

// Event representa um evento
type Event struct {
	ID             string    `json:"id"`
	UserID         string    `json:"user_id"`
	Title          string    `json:"title"`
	Description    *string   `json:"description"`
	Date           string    `json:"date"`           // YYYY-MM-DD
	Time           *string   `json:"time"`           // HH:MM:SS
	Duration       int       `json:"duration"`       // em minutos
	Location       *string   `json:"location"`
	Type           string    `json:"type"`
	Participants   []string  `json:"participants"`
	AllDay         bool      `json:"all_day"`
	Recurring      bool      `json:"recurring"`
	RecurrenceType *string   `json:"recurrence_type"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

// CreateEventRequest representa a estrutura para criar um evento
type CreateEventRequest struct {
	Title          string   `json:"title" binding:"required,max=200"`
	Description    *string  `json:"description"`
	Date           string   `json:"date" binding:"required"`           // YYYY-MM-DD
	Time           *string  `json:"time"`                              // HH:MM ou HH:MM:SS
	Duration       int      `json:"duration,omitempty" binding:"gte=0"` // em minutos, default 60
	Location       *string  `json:"location,omitempty" binding:"omitempty,max=255"`
	Type           string   `json:"type" binding:"omitempty,oneof=meeting task reminder personal work health other"`
	Participants   []string `json:"participants,omitempty"`
	AllDay         bool     `json:"all_day,omitempty"`
	Recurring      bool     `json:"recurring,omitempty"`
	RecurrenceType *string  `json:"recurrence_type,omitempty" binding:"omitempty,oneof=daily weekly monthly"`
}

// UpdateEventRequest representa a estrutura para atualizar um evento
type UpdateEventRequest struct {
	Title          *string  `json:"title,omitempty" binding:"omitempty,max=200"`
	Description    *string  `json:"description,omitempty"`
	Date           *string  `json:"date,omitempty"`
	Time           *string  `json:"time,omitempty"`
	Duration       *int     `json:"duration,omitempty" binding:"omitempty,gte=0"`
	Location       *string  `json:"location,omitempty" binding:"omitempty,max=255"`
	Type           *string  `json:"type,omitempty" binding:"omitempty,oneof=meeting task reminder personal work health other"`
	Participants   []string `json:"participants,omitempty"`
	AllDay         *bool    `json:"all_day,omitempty"`
	Recurring      *bool    `json:"recurring,omitempty"`
	RecurrenceType *string  `json:"recurrence_type,omitempty" binding:"omitempty,oneof=daily weekly monthly"`
}

// CreateEvent cria um novo evento
func (h *EventHandler) CreateEvent(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind event creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Definir valores padrão
	if req.Type == "" {
		req.Type = "other"
	}
	if req.Duration == 0 {
		req.Duration = 60 // 1 hora por padrão
	}

	// Validar data
	if _, err := time.Parse("2006-01-02", req.Date); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de data inválido. Use YYYY-MM-DD"})
		return
	}

	// Validar time se fornecido
	if req.Time != nil && *req.Time != "" {
		// Aceitar tanto HH:MM quanto HH:MM:SS
		if _, err := time.Parse("15:04", *req.Time); err != nil {
			if _, err := time.Parse("15:04:05", *req.Time); err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de horário inválido. Use HH:MM ou HH:MM:SS"})
				return
			}
		}
		// Se foi informado apenas HH:MM, adicionar os segundos
		if len(*req.Time) == 5 {
			*req.Time += ":00"
		}
	}

	// Se for all_day, ignorar time
	if req.AllDay && req.Time != nil {
		req.Time = nil
	}

	// Validar recorrência
	if req.Recurring && req.RecurrenceType == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tipo de recorrência é obrigatório quando recurring=true"})
		return
	}

	event := &Event{
		ID:             uuid.New().String(),
		UserID:         userID.(string),
		Title:          req.Title,
		Description:    req.Description,
		Date:           req.Date,
		Time:           req.Time,
		Duration:       req.Duration,
		Location:       req.Location,
		Type:           req.Type,
		Participants:   req.Participants,
		AllDay:         req.AllDay,
		Recurring:      req.Recurring,
		RecurrenceType: req.RecurrenceType,
	}

	query := `
		INSERT INTO events (id, user_id, title, description, date, time, duration, location, type, participants, all_day, recurring, recurrence_type)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING created_at, updated_at`

	var timeValue interface{}
	if event.Time != nil {
		timeValue = *event.Time
	}

	var recurrenceValue interface{}
	if event.RecurrenceType != nil {
		recurrenceValue = *event.RecurrenceType
	}

	err := h.db.QueryRow(query,
		event.ID, event.UserID, event.Title, event.Description,
		event.Date, timeValue, event.Duration, event.Location,
		event.Type, pq.Array(event.Participants), event.AllDay,
		event.Recurring, recurrenceValue).Scan(&event.CreatedAt, &event.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create event")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar evento"})
		return
	}

	log.Info().
		Str("event_id", event.ID).
		Str("user_id", event.UserID).
		Str("title", event.Title).
		Str("date", event.Date).
		Msg("Event created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": event})
}

// GetEvents recupera todos os eventos do usuário
func (h *EventHandler) GetEvents(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Parâmetros de consulta opcionais
	eventType := c.Query("type")
	dateFrom := c.Query("date_from")
	dateTo := c.Query("date_to")
	allDay := c.Query("all_day")

	query := `
		SELECT id, user_id, title, description, date, time, duration, location,
		       type, participants, all_day, recurring, recurrence_type, created_at, updated_at
		FROM events 
		WHERE user_id = $1`
	
	var args []interface{}
	args = append(args, userID)
	argIndex := 2

	if eventType != "" {
		query += " AND type = $" + strconv.Itoa(argIndex)
		args = append(args, eventType)
		argIndex++
	}

	if dateFrom != "" {
		query += " AND date >= $" + strconv.Itoa(argIndex)
		args = append(args, dateFrom)
		argIndex++
	}

	if dateTo != "" {
		query += " AND date <= $" + strconv.Itoa(argIndex)
		args = append(args, dateTo)
		argIndex++
	}

	if allDay != "" {
		isAllDay := allDay == "true"
		query += " AND all_day = $" + strconv.Itoa(argIndex)
		args = append(args, isAllDay)
	}

	query += " ORDER BY date ASC, time ASC NULLS LAST"

	rows, err := h.db.Query(query, args...)
	if err != nil {
		log.Error().Err(err).Msg("Failed to query events")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar eventos"})
		return
	}
	defer rows.Close()

	var events []Event
	for rows.Next() {
		var event Event
		var description, time, location, recurrenceType sql.NullString

		err := rows.Scan(
			&event.ID, &event.UserID, &event.Title, &description,
			&event.Date, &time, &event.Duration, &location,
			&event.Type, pq.Array(&event.Participants), &event.AllDay,
			&event.Recurring, &recurrenceType,
			&event.CreatedAt, &event.UpdatedAt)

		if err != nil {
			log.Error().Err(err).Msg("Failed to scan event")
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar eventos"})
			return
		}

		if description.Valid {
			event.Description = &description.String
		}
		if time.Valid {
			event.Time = &time.String
		}
		if location.Valid {
			event.Location = &location.String
		}
		if recurrenceType.Valid {
			event.RecurrenceType = &recurrenceType.String
		}

		events = append(events, event)
	}

	c.JSON(http.StatusOK, gin.H{"data": events})
}

// GetEvent recupera um evento específico
func (h *EventHandler) GetEvent(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	eventID := c.Param("id")
	if eventID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do evento é obrigatório"})
		return
	}

	query := `
		SELECT id, user_id, title, description, date, time, duration, location,
		       type, participants, all_day, recurring, recurrence_type, created_at, updated_at
		FROM events 
		WHERE id = $1 AND user_id = $2`

	var event Event
	var description, time, location, recurrenceType sql.NullString

	err := h.db.QueryRow(query, eventID, userID).Scan(
		&event.ID, &event.UserID, &event.Title, &description,
		&event.Date, &time, &event.Duration, &location,
		&event.Type, pq.Array(&event.Participants), &event.AllDay,
		&event.Recurring, &recurrenceType,
		&event.CreatedAt, &event.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado"})
			return
		}
		log.Error().Err(err).Msg("Failed to get event")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar evento"})
		return
	}

	if description.Valid {
		event.Description = &description.String
	}
	if time.Valid {
		event.Time = &time.String
	}
	if location.Valid {
		event.Location = &location.String
	}
	if recurrenceType.Valid {
		event.RecurrenceType = &recurrenceType.String
	}

	c.JSON(http.StatusOK, gin.H{"data": event})
}

// UpdateEvent atualiza um evento existente
func (h *EventHandler) UpdateEvent(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	eventID := c.Param("id")
	if eventID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do evento é obrigatório"})
		return
	}

	var req UpdateEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind event update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Validações
	if req.Date != nil {
		if _, err := time.Parse("2006-01-02", *req.Date); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de data inválido. Use YYYY-MM-DD"})
			return
		}
	}

	if req.Time != nil && *req.Time != "" {
		if _, err := time.Parse("15:04", *req.Time); err != nil {
			if _, err := time.Parse("15:04:05", *req.Time); err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de horário inválido. Use HH:MM ou HH:MM:SS"})
				return
			}
		}
		if len(*req.Time) == 5 {
			*req.Time += ":00"
		}
	}

	if req.Recurring != nil && *req.Recurring && req.RecurrenceType == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tipo de recorrência é obrigatório quando recurring=true"})
		return
	}

	// Verificar se o evento existe e pertence ao usuário
	var exists_check int
	checkQuery := "SELECT 1 FROM events WHERE id = $1 AND user_id = $2"
	err := h.db.QueryRow(checkQuery, eventID, userID).Scan(&exists_check)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado"})
			return
		}
		log.Error().Err(err).Msg("Failed to check event existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar evento"})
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
	if req.Date != nil {
		setParts = append(setParts, "date = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Date)
		argIndex++
	}
	if req.Time != nil {
		setParts = append(setParts, "time = $"+strconv.Itoa(argIndex))
		args = append(args, req.Time)
		argIndex++
	}
	if req.Duration != nil {
		setParts = append(setParts, "duration = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Duration)
		argIndex++
	}
	if req.Location != nil {
		setParts = append(setParts, "location = $"+strconv.Itoa(argIndex))
		args = append(args, req.Location)
		argIndex++
	}
	if req.Type != nil {
		setParts = append(setParts, "type = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Type)
		argIndex++
	}
	if req.Participants != nil {
		setParts = append(setParts, "participants = $"+strconv.Itoa(argIndex))
		args = append(args, pq.Array(req.Participants))
		argIndex++
	}
	if req.AllDay != nil {
		setParts = append(setParts, "all_day = $"+strconv.Itoa(argIndex))
		args = append(args, *req.AllDay)
		argIndex++
	}
	if req.Recurring != nil {
		setParts = append(setParts, "recurring = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Recurring)
		argIndex++
	}
	if req.RecurrenceType != nil {
		setParts = append(setParts, "recurrence_type = $"+strconv.Itoa(argIndex))
		args = append(args, req.RecurrenceType)
		argIndex++
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	// Adicionar updated_at
	setParts = append(setParts, "updated_at = NOW()")

	// Adicionar WHERE clause
	args = append(args, eventID, userID)
	whereClause := " WHERE id = $" + strconv.Itoa(argIndex) + " AND user_id = $" + strconv.Itoa(argIndex+1)

	query := "UPDATE events SET " + string(setParts[0])
	for i := 1; i < len(setParts); i++ {
		query += ", " + setParts[i]
	}
	query += whereClause + " RETURNING id, user_id, title, description, date, time, duration, location, type, participants, all_day, recurring, recurrence_type, created_at, updated_at"

	var event Event
	var description, time, location, recurrenceType sql.NullString

	err = h.db.QueryRow(query, args...).Scan(
		&event.ID, &event.UserID, &event.Title, &description,
		&event.Date, &time, &event.Duration, &location,
		&event.Type, pq.Array(&event.Participants), &event.AllDay,
		&event.Recurring, &recurrenceType,
		&event.CreatedAt, &event.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to update event")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar evento"})
		return
	}

	if description.Valid {
		event.Description = &description.String
	}
	if time.Valid {
		event.Time = &time.String
	}
	if location.Valid {
		event.Location = &location.String
	}
	if recurrenceType.Valid {
		event.RecurrenceType = &recurrenceType.String
	}

	log.Info().
		Str("event_id", event.ID).
		Str("user_id", event.UserID).
		Msg("Event updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": event})
}

// DeleteEvent exclui um evento
func (h *EventHandler) DeleteEvent(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	eventID := c.Param("id")
	if eventID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do evento é obrigatório"})
		return
	}

	query := "DELETE FROM events WHERE id = $1 AND user_id = $2"
	result, err := h.db.Exec(query, eventID, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to delete event")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao excluir evento"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Error().Err(err).Msg("Failed to get rows affected")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}

	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Evento não encontrado"})
		return
	}

	log.Info().
		Str("event_id", eventID).
		Str("user_id", userID.(string)).
		Msg("Event deleted successfully")

	c.JSON(http.StatusOK, gin.H{"message": "Evento excluído com sucesso"})
} 