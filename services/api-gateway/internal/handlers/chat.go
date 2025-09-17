package handlers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog/log"
)

type ChatHandler struct {
	db *sql.DB
}

func NewChatHandler(db *sql.DB) *ChatHandler {
	return &ChatHandler{db: db}
}

// Conversation representa uma conversa
type Conversation struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Title     *string   `json:"title"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	Messages  []Message `json:"messages,omitempty"` // Incluído apenas quando solicitado
}

// Message representa uma mensagem
type Message struct {
	ID             string    `json:"id"`
	ConversationID string    `json:"conversation_id"`
	Role           string    `json:"role"`    // user, assistant, system
	Content        string    `json:"content"`
	CreatedAt      time.Time `json:"created_at"`
}

// CreateConversationRequest representa a estrutura para criar uma conversa
type CreateConversationRequest struct {
	Title *string `json:"title,omitempty" binding:"omitempty,max=255"`
}

// CreateMessageRequest representa a estrutura para criar uma mensagem
type CreateMessageRequest struct {
	Role    string `json:"role" binding:"required,oneof=user assistant system"`
	Content string `json:"content" binding:"required"`
}

// UpdateConversationRequest representa a estrutura para atualizar uma conversa
type UpdateConversationRequest struct {
	Title *string `json:"title,omitempty" binding:"omitempty,max=255"`
}

// ===============================
// CONVERSATION HANDLERS
// ===============================

// CreateConversation cria uma nova conversa
func (h *ChatHandler) CreateConversation(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateConversationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind conversation creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	conversation := &Conversation{
		ID:     uuid.New().String(),
		UserID: userID.(string),
		Title:  req.Title,
	}

	query := `
		INSERT INTO conversations (id, user_id, title)
		VALUES ($1, $2, $3)
		RETURNING created_at, updated_at`

	var titleValue interface{}
	if conversation.Title != nil {
		titleValue = *conversation.Title
	}

	err := h.db.QueryRow(query,
		conversation.ID, conversation.UserID, titleValue).Scan(&conversation.CreatedAt, &conversation.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create conversation")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar conversa"})
		return
	}

	log.Info().
		Str("conversation_id", conversation.ID).
		Str("user_id", conversation.UserID).
		Msg("Conversation created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": conversation})
}

// GetConversations recupera todas as conversas do usuário
func (h *ChatHandler) GetConversations(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Parâmetro para incluir mensagens
	includeMessages := c.Query("include_messages") == "true"

	query := `
		SELECT id, user_id, title, created_at, updated_at
		FROM conversations 
		WHERE user_id = $1
		ORDER BY updated_at DESC`

	rows, err := h.db.Query(query, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to query conversations")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar conversas"})
		return
	}
	defer rows.Close()

	var conversations []Conversation
	for rows.Next() {
		var conversation Conversation
		var title sql.NullString

		err := rows.Scan(
			&conversation.ID, &conversation.UserID, &title,
			&conversation.CreatedAt, &conversation.UpdatedAt)

		if err != nil {
			log.Error().Err(err).Msg("Failed to scan conversation")
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar conversas"})
			return
		}

		if title.Valid {
			conversation.Title = &title.String
		}

		// Incluir mensagens se solicitado
		if includeMessages {
			messages, err := h.getMessagesByConversationID(conversation.ID)
			if err != nil {
				log.Error().Err(err).Str("conversation_id", conversation.ID).Msg("Failed to get messages for conversation")
				// Continua sem as mensagens em caso de erro
			} else {
				conversation.Messages = messages
			}
		}

		conversations = append(conversations, conversation)
	}

	c.JSON(http.StatusOK, gin.H{"data": conversations})
}

// GetConversation recupera uma conversa específica
func (h *ChatHandler) GetConversation(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	conversationID := c.Param("id")
	if conversationID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da conversa é obrigatório"})
		return
	}

	query := `
		SELECT id, user_id, title, created_at, updated_at
		FROM conversations 
		WHERE id = $1 AND user_id = $2`

	var conversation Conversation
	var title sql.NullString

	err := h.db.QueryRow(query, conversationID, userID).Scan(
		&conversation.ID, &conversation.UserID, &title,
		&conversation.CreatedAt, &conversation.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Conversa não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to get conversation")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar conversa"})
		return
	}

	if title.Valid {
		conversation.Title = &title.String
	}

	// Sempre incluir mensagens quando buscar uma conversa específica
	messages, err := h.getMessagesByConversationID(conversation.ID)
	if err != nil {
		log.Error().Err(err).Str("conversation_id", conversation.ID).Msg("Failed to get messages for conversation")
	} else {
		conversation.Messages = messages
	}

	c.JSON(http.StatusOK, gin.H{"data": conversation})
}

// UpdateConversation atualiza uma conversa existente
func (h *ChatHandler) UpdateConversation(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	conversationID := c.Param("id")
	if conversationID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da conversa é obrigatório"})
		return
	}

	var req UpdateConversationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind conversation update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	if req.Title == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	query := `
		UPDATE conversations 
		SET title = $1, updated_at = NOW()
		WHERE id = $2 AND user_id = $3
		RETURNING id, user_id, title, created_at, updated_at`

	var conversation Conversation
	var title sql.NullString

	err := h.db.QueryRow(query, req.Title, conversationID, userID).Scan(
		&conversation.ID, &conversation.UserID, &title,
		&conversation.CreatedAt, &conversation.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Conversa não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to update conversation")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar conversa"})
		return
	}

	if title.Valid {
		conversation.Title = &title.String
	}

	log.Info().
		Str("conversation_id", conversation.ID).
		Str("user_id", conversation.UserID).
		Msg("Conversation updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": conversation})
}

// DeleteConversation exclui uma conversa e todas suas mensagens
func (h *ChatHandler) DeleteConversation(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	conversationID := c.Param("id")
	if conversationID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da conversa é obrigatório"})
		return
	}

	// As mensagens serão excluídas automaticamente devido ao CASCADE
	query := "DELETE FROM conversations WHERE id = $1 AND user_id = $2"
	result, err := h.db.Exec(query, conversationID, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to delete conversation")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao excluir conversa"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Error().Err(err).Msg("Failed to get rows affected")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}

	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Conversa não encontrada"})
		return
	}

	log.Info().
		Str("conversation_id", conversationID).
		Str("user_id", userID.(string)).
		Msg("Conversation deleted successfully")

	c.JSON(http.StatusOK, gin.H{"message": "Conversa excluída com sucesso"})
}

// ===============================
// MESSAGE HANDLERS
// ===============================

// CreateMessage cria uma nova mensagem em uma conversa
func (h *ChatHandler) CreateMessage(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	conversationID := c.Param("id")
	if conversationID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da conversa é obrigatório"})
		return
	}

	var req CreateMessageRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind message creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Verificar se a conversa existe e pertence ao usuário
	var exists_check int
	checkQuery := "SELECT 1 FROM conversations WHERE id = $1 AND user_id = $2"
	err := h.db.QueryRow(checkQuery, conversationID, userID).Scan(&exists_check)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Conversa não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to check conversation existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar conversa"})
		return
	}

	message := &Message{
		ID:             uuid.New().String(),
		ConversationID: conversationID,
		Role:           req.Role,
		Content:        req.Content,
	}

	// Iniciar transação para criar mensagem e atualizar conversa
	tx, err := h.db.Begin()
	if err != nil {
		log.Error().Err(err).Msg("Failed to begin transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}
	defer tx.Rollback()

	// Criar mensagem
	messageQuery := `
		INSERT INTO messages (id, conversation_id, role, content)
		VALUES ($1, $2, $3, $4)
		RETURNING created_at`

	err = tx.QueryRow(messageQuery,
		message.ID, message.ConversationID, message.Role, message.Content).Scan(&message.CreatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create message")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar mensagem"})
		return
	}

	// Atualizar updated_at da conversa
	updateConvQuery := "UPDATE conversations SET updated_at = NOW() WHERE id = $1"
	_, err = tx.Exec(updateConvQuery, conversationID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to update conversation timestamp")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar conversa"})
		return
	}

	// Commit da transação
	if err = tx.Commit(); err != nil {
		log.Error().Err(err).Msg("Failed to commit transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao salvar mensagem"})
		return
	}

	log.Info().
		Str("message_id", message.ID).
		Str("conversation_id", message.ConversationID).
		Str("role", message.Role).
		Msg("Message created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": message})
}

// GetMessages recupera todas as mensagens de uma conversa
func (h *ChatHandler) GetMessages(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	conversationID := c.Param("id")
	if conversationID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da conversa é obrigatório"})
		return
	}

	// Verificar se a conversa existe e pertence ao usuário
	var exists_check int
	checkQuery := "SELECT 1 FROM conversations WHERE id = $1 AND user_id = $2"
	err := h.db.QueryRow(checkQuery, conversationID, userID).Scan(&exists_check)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Conversa não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to check conversation existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar conversa"})
		return
	}

	messages, err := h.getMessagesByConversationID(conversationID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to get messages")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar mensagens"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": messages})
}

// ===============================
// HELPER FUNCTIONS
// ===============================

// getMessagesByConversationID recupera todas as mensagens de uma conversa
func (h *ChatHandler) getMessagesByConversationID(conversationID string) ([]Message, error) {
	query := `
		SELECT id, conversation_id, role, content, created_at
		FROM messages 
		WHERE conversation_id = $1
		ORDER BY created_at ASC`

	rows, err := h.db.Query(query, conversationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []Message
	for rows.Next() {
		var message Message

		err := rows.Scan(
			&message.ID, &message.ConversationID, &message.Role,
			&message.Content, &message.CreatedAt)

		if err != nil {
			return nil, err
		}

		messages = append(messages, message)
	}

	return messages, nil
} 