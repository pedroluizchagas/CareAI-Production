package handlers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/rs/zerolog"
	"golang.org/x/crypto/bcrypt"

	"api-gateway/internal/auth"
	"api-gateway/internal/middleware"
	"api-gateway/internal/models"
)

// AuthHandler manipula as rotas de autenticação
type AuthHandler struct {
	db         *sql.DB
	jwtService *auth.JWTService
	logger     *zerolog.Logger
	validator  *validator.Validate
}

// NewAuthHandler cria uma nova instância do handler de autenticação
func NewAuthHandler(db *sql.DB, jwtService *auth.JWTService, logger *zerolog.Logger) *AuthHandler {
	return &AuthHandler{
		db:         db,
		jwtService: jwtService,
		logger:     logger,
		validator:  validator.New(),
	}
}

// Register registra um novo usuário
func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	// Validar dados
	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Verificar se o email já existe
	var exists bool
	err := h.db.QueryRow("SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)", req.Email).Scan(&exists)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to check email existence")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	if exists {
		middleware.JSONError(c, http.StatusConflict, "Email already exists")
		return
	}

	// Hash da senha
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to hash password")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Criar usuário
	userID := uuid.New().String()
	now := time.Now()

	user := &models.User{
		ID:           userID,
		Name:         req.Name,
		Email:        req.Email,
		Password:     string(hashedPassword),
		CreatedAt:    now,
		UpdatedAt:    now,
		LastActiveAt: now,
	}

	// Inserir no banco
	_, err = h.db.Exec(`
		INSERT INTO users (id, name, email, password_hash, created_at, updated_at, last_active_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, user.ID, user.Name, user.Email, user.Password, user.CreatedAt, user.UpdatedAt, user.LastActiveAt)

	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create user")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to create user")
		return
	}

	// Criar configurações padrão para o usuário
	_, err = h.db.Exec(`
		INSERT INTO settings (user_id, notifications, appearance, privacy, general)
		VALUES ($1, $2, $3, $4, $5)
	`, userID, 
		`{"tasks": true, "events": true, "goals": true, "finances": false, "email": true, "push": true}`,
		`{"theme": "dark", "language": "pt-BR", "compactMode": false, "animationsEnabled": true}`,
		`{"profileVisible": true, "dataSharing": false, "analytics": true}`,
		`{"autoSave": true, "backupEnabled": true, "currency": "BRL", "dateFormat": "DD/MM/YYYY", "timeFormat": "24h"}`,
	)

	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create default settings")
		// Não falhar o registro por causa das configurações
	}

	// Gerar tokens
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	refreshToken, err := h.jwtService.GenerateRefreshToken(user.ID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate refresh token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate refresh token")
		return
	}

	// Remover password do response
	user.Password = ""

	response := &models.AuthResponse{
		User:         user,
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
	}

	h.logger.Info().Str("user_id", user.ID).Msg("User registered successfully")
	middleware.JSONSuccess(c, response, "User registered successfully")
}

// Login autentica um usuário
func (h *AuthHandler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	// Validar dados
	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Buscar usuário por email
	var user models.User
	err := h.db.QueryRow(`
		SELECT id, name, email, password_hash, avatar, phone, birth_date, location, 
			   occupation, bio, website, created_at, updated_at, last_active_at
		FROM users WHERE email = $1
	`, req.Email).Scan(
		&user.ID, &user.Name, &user.Email, &user.Password, &user.Avatar,
		&user.Phone, &user.BirthDate, &user.Location, &user.Occupation,
		&user.Bio, &user.Website, &user.CreatedAt, &user.UpdatedAt, &user.LastActiveAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			middleware.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
			return
		}
		h.logger.Error().Err(err).Msg("Failed to find user")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Verificar senha
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		middleware.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
		return
	}

	// Atualizar último acesso
	_, err = h.db.Exec("UPDATE users SET last_active_at = NOW() WHERE id = $1", user.ID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to update last active")
		// Não falhar o login por causa disso
	}

	// Gerar tokens
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	refreshToken, err := h.jwtService.GenerateRefreshToken(user.ID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate refresh token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate refresh token")
		return
	}

	// Remover password do response
	user.Password = ""

	response := &models.AuthResponse{
		User:         &user,
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
	}

	h.logger.Info().Str("user_id", user.ID).Msg("User logged in successfully")
	middleware.JSONSuccess(c, response, "Login successful")
}

// RefreshToken gera um novo token de acesso usando o refresh token
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	var req struct {
		RefreshToken string `json:"refresh_token" validate:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	// Validar refresh token
	claims, err := h.jwtService.ValidateToken(req.RefreshToken)
	if err != nil {
		middleware.JSONError(c, http.StatusUnauthorized, "Invalid refresh token", err.Error())
		return
	}

	// Buscar dados do usuário
	var user models.User
	err = h.db.QueryRow(`
		SELECT id, name, email, avatar, created_at, updated_at, last_active_at
		FROM users WHERE id = $1
	`, claims.UserID).Scan(
		&user.ID, &user.Name, &user.Email, &user.Avatar,
		&user.CreatedAt, &user.UpdatedAt, &user.LastActiveAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			middleware.JSONError(c, http.StatusUnauthorized, "User not found")
			return
		}
		h.logger.Error().Err(err).Msg("Failed to find user for refresh")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Gerar novos tokens
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate new access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	newRefreshToken, err := h.jwtService.GenerateRefreshToken(user.ID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate new refresh token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate refresh token")
		return
	}

	response := &models.AuthResponse{
		User:         &user,
		AccessToken:  accessToken,
		RefreshToken: newRefreshToken,
	}

	middleware.JSONSuccess(c, response, "Tokens refreshed successfully")
}

// Logout invalida o token (para implementação futura com blacklist)
func (h *AuthHandler) Logout(c *gin.Context) {
	userID := auth.GetUserIDFromContext(c)
	
	// Por enquanto, apenas log do logout
	// Em produção, implementaríamos um blacklist de tokens
	h.logger.Info().Str("user_id", userID).Msg("User logged out")
	
	middleware.JSONSuccess(c, gin.H{"logged_out": true}, "Logout successful")
} 