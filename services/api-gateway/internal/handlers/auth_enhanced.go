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

// AuthHandlerEnhanced manipula as rotas de autenticacao com seguranca aprimorada
type AuthHandlerEnhanced struct {
	db              *sql.DB
	jwtService      *auth.JWTService
	passwordService *auth.PasswordService
	sessionService  *auth.SessionService
	rateLimiter     *auth.RateLimiterService
	logger          *zerolog.Logger
	validator       *validator.Validate
}

// NewAuthHandlerEnhanced cria uma nova instancia do handler de autenticacao aprimorado
func NewAuthHandlerEnhanced(
	db *sql.DB,
	jwtService *auth.JWTService,
	logger *zerolog.Logger,
) *AuthHandlerEnhanced {
	return &AuthHandlerEnhanced{
		db:              db,
		jwtService:      jwtService,
		passwordService: auth.NewPasswordService(),
		sessionService:  auth.NewSessionService(db, logger),
		rateLimiter:     auth.NewRateLimiterService(db, logger),
		logger:          logger,
		validator:       validator.New(),
	}
}

// Register registra um novo usuario com seguranca aprimorada
func (h *AuthHandlerEnhanced) Register(c *gin.Context) {
	ctx := c.Request.Context()

	// Verificar rate limit
	clientKey := h.rateLimiter.GetClientKey(c)
	allowed, err := h.rateLimiter.CheckRateLimit(ctx, clientKey, auth.DefaultAuthRateLimit)
	if err != nil {
		h.logger.Error().Err(err).Msg("Rate limit check failed")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	if !allowed {
		middleware.JSONError(c, http.StatusTooManyRequests, "Too many registration attempts", "Please try again later")
		return
	}

	// Parse e validar request
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Validar forca da senha
	if err := h.passwordService.ValidatePasswordStrength(req.Password); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Password too weak", err.Error())
		return
	}

	// Verificar se o email ja existe
	var exists bool
	err = h.db.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)", req.Email).Scan(&exists)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to check email existence")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	if exists {
		middleware.JSONError(c, http.StatusConflict, "Email already exists")
		return
	}

	// Hash da senha com Argon2id
	hashedPassword, err := h.passwordService.HashPassword(req.Password)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to hash password")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Criar usuario
	userID := uuid.New().String()
	now := time.Now()

	// Definir valores padrao
	locale := req.Locale
	if locale == "" {
		locale = "pt-BR"
	}

	timezone := req.Timezone
	if timezone == "" {
		timezone = "UTC"
	}

	user := &models.User{
		ID:           userID,
		Name:         req.Name,
		Email:        req.Email,
		Password:     hashedPassword,
		Locale:       locale,
		Timezone:     timezone,
		CreatedAt:    now,
		UpdatedAt:    now,
		LastActiveAt: now,
	}

	// Inserir no banco com campos adicionais
	_, err = h.db.ExecContext(ctx, `
		INSERT INTO users (id, name, email, password_hash, phone, locale, timezone, created_at, updated_at, last_active_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`, user.ID, user.Name, user.Email, user.Password, 
		sql.NullString{String: req.Phone, Valid: req.Phone != ""}, 
		user.Locale, user.Timezone, user.CreatedAt, user.UpdatedAt, user.LastActiveAt)

	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create user")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to create user")
		return
	}

	// Criar sessao e refresh token
	session, refreshToken, err := h.sessionService.CreateSession(ctx, userID, c)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create session")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to create session")
		return
	}

	// Gerar access token
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	// Limpar senha do response
	user.Password = ""

	h.logger.Info().
		Str("user_id", user.ID).
		Str("email", user.Email).
		Str("session_id", session.ID).
		Msg("User registered successfully")

	c.JSON(http.StatusCreated, models.AuthResponse{
		User:         user,
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
	})
}

// Login autentica um usuario com seguranca aprimorada
func (h *AuthHandlerEnhanced) Login(c *gin.Context) {
	ctx := c.Request.Context()

	// Verificar rate limit
	clientKey := h.rateLimiter.GetClientKey(c)
	allowed, err := h.rateLimiter.CheckRateLimit(ctx, clientKey, auth.DefaultAuthRateLimit)
	if err != nil {
		h.logger.Error().Err(err).Msg("Rate limit check failed")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	if !allowed {
		middleware.JSONError(c, http.StatusTooManyRequests, "Too many login attempts", "Please try again later")
		return
	}

	// Parse e validar request
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Buscar usuario por email
	var user models.User
	err = h.db.QueryRowContext(ctx, `
		SELECT id, name, email, password_hash, avatar, phone, birth_date, location, 
			   occupation, bio, website, locale, timezone, email_verified_at, phone_verified_at,
			   created_at, updated_at, last_active_at
		FROM users WHERE email = $1
	`, req.Email).Scan(
		&user.ID, &user.Name, &user.Email, &user.Password, &user.Avatar,
		&user.Phone, &user.BirthDate, &user.Location, &user.Occupation,
		&user.Bio, &user.Website, &user.Locale, &user.Timezone,
		&user.EmailVerifiedAt, &user.PhoneVerifiedAt,
		&user.CreatedAt, &user.UpdatedAt, &user.LastActiveAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			h.logger.Warn().Str("email", req.Email).Msg("Login attempt with non-existent email")
			middleware.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
			return
		}
		h.logger.Error().Err(err).Msg("Failed to find user")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Verificar senha (suporte a bcrypt legado, argon2id e detecao de hash corrompido)
	var passwordValid bool
	
	// Verificar se o hash esta corrompido
	if h.passwordService.IsCorruptedHash(user.Password) {
		h.logger.Warn().Str("user_id", user.ID).Str("email", req.Email).
			Int("hash_length", len(user.Password)).
			Msg("User has corrupted password hash - login denied, password reset required")
		middleware.JSONError(c, http.StatusUnauthorized, 
			"Password hash is corrupted. Please reset your password.", 
			"CORRUPTED_HASH")
		return
	}
	
	if h.passwordService.IsLegacyBcryptHash(user.Password) {
		// Verificar com bcrypt (compatibilidade)
		err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password))
		passwordValid = err == nil

		// TODO: Em background, migrar para argon2id
		if passwordValid {
			h.logger.Info().Str("user_id", user.ID).Msg("User using legacy bcrypt hash - should migrate")
		}
	} else {
		// Verificar com argon2id
		passwordValid, err = h.passwordService.VerifyPassword(req.Password, user.Password)
		if err != nil {
			h.logger.Error().Err(err).Str("user_id", user.ID).Msg("Failed to verify password")
			middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
			return
		}
	}

	if !passwordValid {
		h.logger.Warn().Str("user_id", user.ID).Str("email", req.Email).Msg("Invalid password attempt")
		middleware.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
		return
	}

	// Atualizar ultimo acesso
	_, err = h.db.ExecContext(ctx, "UPDATE users SET last_active_at = NOW() WHERE id = $1", user.ID)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to update last active")
		// Nao falhar o login por causa disso
	}

	// Criar sessao e refresh token
	session, refreshToken, err := h.sessionService.CreateSession(ctx, user.ID, c)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to create session")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to create session")
		return
	}

	// Gerar access token
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	// Limpar senha do response
	user.Password = ""

	h.logger.Info().
		Str("user_id", user.ID).
		Str("email", user.Email).
		Str("session_id", session.ID).
		Msg("User logged in successfully")

	c.JSON(http.StatusOK, models.AuthResponse{
		User:         &user,
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
	})
}

// RefreshToken renova o access token usando refresh token
func (h *AuthHandlerEnhanced) RefreshToken(c *gin.Context) {
	ctx := c.Request.Context()

	var req models.RefreshTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Validar refresh token
	session, err := h.sessionService.ValidateRefreshToken(ctx, req.RefreshToken)
	if err != nil {
		middleware.JSONError(c, http.StatusUnauthorized, "Invalid refresh token")
		return
	}

	// Buscar dados do usuario
	var user models.User
	err = h.db.QueryRowContext(ctx, `
		SELECT id, name, email FROM users WHERE id = $1
	`, session.UserID).Scan(&user.ID, &user.Name, &user.Email)

	if err != nil {
		h.logger.Error().Err(err).Str("user_id", session.UserID).Msg("Failed to find user for refresh")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Gerar novo access token
	accessToken, err := h.jwtService.GenerateToken(user.ID, user.Email, user.Name)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to generate access token")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to generate token")
		return
	}

	h.logger.Info().
		Str("user_id", user.ID).
		Str("session_id", session.ID).
		Msg("Access token refreshed")

	c.JSON(http.StatusOK, gin.H{
		"access_token": accessToken,
	})
}

// Logout revoga a sessao atual
func (h *AuthHandlerEnhanced) Logout(c *gin.Context) {
	ctx := c.Request.Context()

	var req models.RefreshTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	// Validar e revogar refresh token
	session, err := h.sessionService.ValidateRefreshToken(ctx, req.RefreshToken)
	if err != nil {
		// Mesmo com token invalido, responder sucesso (idempotencia)
		c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
		return
	}

	err = h.sessionService.RevokeSession(ctx, session.ID)
	if err != nil {
		h.logger.Error().Err(err).Str("session_id", session.ID).Msg("Failed to revoke session")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	h.logger.Info().
		Str("user_id", session.UserID).
		Str("session_id", session.ID).
		Msg("User logged out")

	c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
}

// ResetPassword permite resetar senha corrompida (temporario para desenvolvimento)
func (h *AuthHandlerEnhanced) ResetPassword(c *gin.Context) {
	ctx := c.Request.Context()

	var req struct {
		Email       string `json:"email" validate:"required,email"`
		NewPassword string `json:"new_password" validate:"required,min=8"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	if err := h.validator.Struct(req); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Validation failed", err.Error())
		return
	}

	// Validar forca da nova senha
	if err := h.passwordService.ValidatePasswordStrength(req.NewPassword); err != nil {
		middleware.JSONError(c, http.StatusBadRequest, "Password too weak", err.Error())
		return
	}

	// Verificar se o usuario existe
	var userID string
	var currentHash string
	err := h.db.QueryRowContext(ctx, `
		SELECT id, password_hash FROM users WHERE email = $1
	`, req.Email).Scan(&userID, &currentHash)

	if err != nil {
		if err == sql.ErrNoRows {
			middleware.JSONError(c, http.StatusNotFound, "User not found")
			return
		}
		h.logger.Error().Err(err).Msg("Failed to find user for password reset")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Gerar novo hash com Argon2id
	newHash, err := h.passwordService.HashPassword(req.NewPassword)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to hash new password")
		middleware.JSONError(c, http.StatusInternalServerError, "Internal server error")
		return
	}

	// Atualizar senha no banco
	_, err = h.db.ExecContext(ctx, `
		UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2
	`, newHash, userID)

	if err != nil {
		h.logger.Error().Err(err).Str("user_id", userID).Msg("Failed to update password")
		middleware.JSONError(c, http.StatusInternalServerError, "Failed to update password")
		return
	}

	h.logger.Info().
		Str("user_id", userID).
		Str("email", req.Email).
		Bool("was_corrupted", h.passwordService.IsCorruptedHash(currentHash)).
		Int("old_hash_length", len(currentHash)).
		Msg("Password reset successfully")

	c.JSON(http.StatusOK, gin.H{
		"message": "Password reset successfully",
		"hash_info": gin.H{
			"was_corrupted": h.passwordService.IsCorruptedHash(currentHash),
			"old_length":    len(currentHash),
			"new_format":    "argon2id",
		},
	})
}
