package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog/log"
)

type SettingsHandler struct {
	db *sql.DB
}

func NewSettingsHandler(db *sql.DB) *SettingsHandler {
	return &SettingsHandler{db: db}
}

// Settings representa as configurações do usuário
type Settings struct {
	ID            string                 `json:"id"`
	UserID        string                 `json:"user_id"`
	Notifications map[string]interface{} `json:"notifications"`
	Appearance    map[string]interface{} `json:"appearance"`
	Privacy       map[string]interface{} `json:"privacy"`
	General       map[string]interface{} `json:"general"`
	CreatedAt     time.Time              `json:"created_at"`
	UpdatedAt     time.Time              `json:"updated_at"`
}

// CreateSettingsRequest representa a estrutura para criar configurações
type CreateSettingsRequest struct {
	Notifications map[string]interface{} `json:"notifications,omitempty"`
	Appearance    map[string]interface{} `json:"appearance,omitempty"`
	Privacy       map[string]interface{} `json:"privacy,omitempty"`
	General       map[string]interface{} `json:"general,omitempty"`
}

// UpdateSettingsRequest representa a estrutura para atualizar configurações
type UpdateSettingsRequest struct {
	Notifications map[string]interface{} `json:"notifications,omitempty"`
	Appearance    map[string]interface{} `json:"appearance,omitempty"`
	Privacy       map[string]interface{} `json:"privacy,omitempty"`
	General       map[string]interface{} `json:"general,omitempty"`
}

// GetSettings recupera as configurações do usuário
func (h *SettingsHandler) GetSettings(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	query := `
		SELECT id, user_id, notifications, appearance, privacy, general, created_at, updated_at
		FROM settings 
		WHERE user_id = $1`

	var settings Settings
	var notificationsJSON, appearanceJSON, privacyJSON, generalJSON []byte

	err := h.db.QueryRow(query, userID).Scan(
		&settings.ID, &settings.UserID,
		&notificationsJSON, &appearanceJSON, &privacyJSON, &generalJSON,
		&settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			// Criar configurações padrão se não existirem
			h.createDefaultSettings(c, userID.(string))
			return
		}
		log.Error().Err(err).Msg("Failed to get settings")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar configurações"})
		return
	}

	// Deserializar campos JSON
	if err := json.Unmarshal(notificationsJSON, &settings.Notifications); err != nil {
		log.Error().Err(err).Msg("Failed to unmarshal notifications JSON")
		settings.Notifications = make(map[string]interface{})
	}

	if err := json.Unmarshal(appearanceJSON, &settings.Appearance); err != nil {
		log.Error().Err(err).Msg("Failed to unmarshal appearance JSON")
		settings.Appearance = make(map[string]interface{})
	}

	if err := json.Unmarshal(privacyJSON, &settings.Privacy); err != nil {
		log.Error().Err(err).Msg("Failed to unmarshal privacy JSON")
		settings.Privacy = make(map[string]interface{})
	}

	if err := json.Unmarshal(generalJSON, &settings.General); err != nil {
		log.Error().Err(err).Msg("Failed to unmarshal general JSON")
		settings.General = make(map[string]interface{})
	}

	c.JSON(http.StatusOK, gin.H{"data": settings})
}

// CreateSettings cria configurações para o usuário (usado internamente)
func (h *SettingsHandler) CreateSettings(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind settings creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Definir valores padrão se não fornecidos
	if req.Notifications == nil {
		req.Notifications = map[string]interface{}{
			"tasks":     true,
			"events":    true,
			"goals":     true,
			"finances":  false,
			"email":     true,
			"push":      true,
		}
	}

	if req.Appearance == nil {
		req.Appearance = map[string]interface{}{
			"theme":             "dark",
			"language":          "pt-BR",
			"compactMode":       false,
			"animationsEnabled": true,
		}
	}

	if req.Privacy == nil {
		req.Privacy = map[string]interface{}{
			"profileVisible": true,
			"dataSharing":    false,
			"analytics":      true,
		}
	}

	if req.General == nil {
		req.General = map[string]interface{}{
			"autoSave":      true,
			"backupEnabled": true,
			"currency":      "BRL",
			"dateFormat":    "DD/MM/YYYY",
			"timeFormat":    "24h",
		}
	}

	settings := &Settings{
		ID:            uuid.New().String(),
		UserID:        userID.(string),
		Notifications: req.Notifications,
		Appearance:    req.Appearance,
		Privacy:       req.Privacy,
		General:       req.General,
	}

	// Serializar campos JSON
	notificationsJSON, _ := json.Marshal(settings.Notifications)
	appearanceJSON, _ := json.Marshal(settings.Appearance)
	privacyJSON, _ := json.Marshal(settings.Privacy)
	generalJSON, _ := json.Marshal(settings.General)

	query := `
		INSERT INTO settings (id, user_id, notifications, appearance, privacy, general)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING created_at, updated_at`

	err := h.db.QueryRow(query,
		settings.ID, settings.UserID,
		notificationsJSON, appearanceJSON, privacyJSON, generalJSON).Scan(&settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create settings")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar configurações"})
		return
	}

	log.Info().
		Str("settings_id", settings.ID).
		Str("user_id", settings.UserID).
		Msg("Settings created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": settings})
}

// UpdateSettings atualiza as configurações do usuário
func (h *SettingsHandler) UpdateSettings(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req UpdateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind settings update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Verificar se as configurações existem
	var settingsID string
	checkQuery := "SELECT id FROM settings WHERE user_id = $1"
	err := h.db.QueryRow(checkQuery, userID).Scan(&settingsID)
	if err != nil {
		if err == sql.ErrNoRows {
			// Criar configurações padrão e depois atualizar
			h.createDefaultSettingsAndUpdate(c, userID.(string), req)
			return
		}
		log.Error().Err(err).Msg("Failed to check settings existence")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao verificar configurações"})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{}
	args := []interface{}{}
	argIndex := 1

	if req.Notifications != nil {
		notificationsJSON, _ := json.Marshal(req.Notifications)
		setParts = append(setParts, "notifications = $"+strconv.Itoa(argIndex))
		args = append(args, notificationsJSON)
		argIndex++
	}

	if req.Appearance != nil {
		appearanceJSON, _ := json.Marshal(req.Appearance)
		setParts = append(setParts, "appearance = $"+strconv.Itoa(argIndex))
		args = append(args, appearanceJSON)
		argIndex++
	}

	if req.Privacy != nil {
		privacyJSON, _ := json.Marshal(req.Privacy)
		setParts = append(setParts, "privacy = $"+strconv.Itoa(argIndex))
		args = append(args, privacyJSON)
		argIndex++
	}

	if req.General != nil {
		generalJSON, _ := json.Marshal(req.General)
		setParts = append(setParts, "general = $"+strconv.Itoa(argIndex))
		args = append(args, generalJSON)
		argIndex++
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	// Adicionar updated_at
	setParts = append(setParts, "updated_at = NOW()")

	// Adicionar WHERE clause
	args = append(args, userID)
	whereClause := " WHERE user_id = $" + strconv.Itoa(argIndex)

	query := "UPDATE settings SET " + string(setParts[0])
	for i := 1; i < len(setParts); i++ {
		query += ", " + setParts[i]
	}
	query += whereClause + " RETURNING id, user_id, notifications, appearance, privacy, general, created_at, updated_at"

	var settings Settings
	var notificationsJSON, appearanceJSON, privacyJSON, generalJSON []byte

	err = h.db.QueryRow(query, args...).Scan(
		&settings.ID, &settings.UserID,
		&notificationsJSON, &appearanceJSON, &privacyJSON, &generalJSON,
		&settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to update settings")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar configurações"})
		return
	}

	// Deserializar campos JSON
	json.Unmarshal(notificationsJSON, &settings.Notifications)
	json.Unmarshal(appearanceJSON, &settings.Appearance)
	json.Unmarshal(privacyJSON, &settings.Privacy)
	json.Unmarshal(generalJSON, &settings.General)

	log.Info().
		Str("settings_id", settings.ID).
		Str("user_id", settings.UserID).
		Msg("Settings updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": settings})
}

// ResetSettings reseta as configurações para os valores padrão
func (h *SettingsHandler) ResetSettings(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Configurações padrão
	defaultNotifications := map[string]interface{}{
		"tasks":     true,
		"events":    true,
		"goals":     true,
		"finances":  false,
		"email":     true,
		"push":      true,
	}

	defaultAppearance := map[string]interface{}{
		"theme":             "dark",
		"language":          "pt-BR",
		"compactMode":       false,
		"animationsEnabled": true,
	}

	defaultPrivacy := map[string]interface{}{
		"profileVisible": true,
		"dataSharing":    false,
		"analytics":      true,
	}

	defaultGeneral := map[string]interface{}{
		"autoSave":      true,
		"backupEnabled": true,
		"currency":      "BRL",
		"dateFormat":    "DD/MM/YYYY",
		"timeFormat":    "24h",
	}

	// Serializar valores padrão
	notificationsJSON, _ := json.Marshal(defaultNotifications)
	appearanceJSON, _ := json.Marshal(defaultAppearance)
	privacyJSON, _ := json.Marshal(defaultPrivacy)
	generalJSON, _ := json.Marshal(defaultGeneral)

	query := `
		UPDATE settings 
		SET notifications = $1, appearance = $2, privacy = $3, general = $4, updated_at = NOW()
		WHERE user_id = $5
		RETURNING id, user_id, notifications, appearance, privacy, general, created_at, updated_at`

	var settings Settings

	err := h.db.QueryRow(query,
		notificationsJSON, appearanceJSON, privacyJSON, generalJSON, userID).Scan(
		&settings.ID, &settings.UserID,
		&notificationsJSON, &appearanceJSON, &privacyJSON, &generalJSON,
		&settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			// Se não existem configurações, criar padrão
			h.createDefaultSettings(c, userID.(string))
			return
		}
		log.Error().Err(err).Msg("Failed to reset settings")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao resetar configurações"})
		return
	}

	// Deserializar campos JSON
	settings.Notifications = defaultNotifications
	settings.Appearance = defaultAppearance
	settings.Privacy = defaultPrivacy
	settings.General = defaultGeneral

	log.Info().
		Str("settings_id", settings.ID).
		Str("user_id", settings.UserID).
		Msg("Settings reset successfully")

	c.JSON(http.StatusOK, gin.H{
		"data":    settings,
		"message": "Configurações resetadas com sucesso",
	})
}

// ===============================
// HELPER FUNCTIONS
// ===============================

// createDefaultSettings cria configurações padrão para o usuário
func (h *SettingsHandler) createDefaultSettings(c *gin.Context, userID string) {
	defaultNotifications := map[string]interface{}{
		"tasks":     true,
		"events":    true,
		"goals":     true,
		"finances":  false,
		"email":     true,
		"push":      true,
	}

	defaultAppearance := map[string]interface{}{
		"theme":             "dark",
		"language":          "pt-BR",
		"compactMode":       false,
		"animationsEnabled": true,
	}

	defaultPrivacy := map[string]interface{}{
		"profileVisible": true,
		"dataSharing":    false,
		"analytics":      true,
	}

	defaultGeneral := map[string]interface{}{
		"autoSave":      true,
		"backupEnabled": true,
		"currency":      "BRL",
		"dateFormat":    "DD/MM/YYYY",
		"timeFormat":    "24h",
	}

	settings := &Settings{
		ID:            uuid.New().String(),
		UserID:        userID,
		Notifications: defaultNotifications,
		Appearance:    defaultAppearance,
		Privacy:       defaultPrivacy,
		General:       defaultGeneral,
	}

	// Serializar campos JSON
	notificationsJSON, _ := json.Marshal(settings.Notifications)
	appearanceJSON, _ := json.Marshal(settings.Appearance)
	privacyJSON, _ := json.Marshal(settings.Privacy)
	generalJSON, _ := json.Marshal(settings.General)

	query := `
		INSERT INTO settings (id, user_id, notifications, appearance, privacy, general)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING created_at, updated_at`

	err := h.db.QueryRow(query,
		settings.ID, settings.UserID,
		notificationsJSON, appearanceJSON, privacyJSON, generalJSON).Scan(&settings.CreatedAt, &settings.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create default settings")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar configurações padrão"})
		return
	}

	log.Info().
		Str("settings_id", settings.ID).
		Str("user_id", settings.UserID).
		Msg("Default settings created successfully")

	c.JSON(http.StatusOK, gin.H{"data": settings})
}

// createDefaultSettingsAndUpdate cria configurações padrão e as atualiza
func (h *SettingsHandler) createDefaultSettingsAndUpdate(c *gin.Context, userID string, req UpdateSettingsRequest) {
	// Criar configurações padrão primeiro
	h.createDefaultSettings(c, userID)

	// Se criou com sucesso, executar a atualização
	// Nota: Isso poderia ser melhorado com uma única transação
	if c.Writer.Status() == 200 {
		h.UpdateSettings(c)
	}
} 