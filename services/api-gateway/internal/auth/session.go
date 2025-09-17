package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog"

	"api-gateway/internal/models"
)

// SessionService gerencia sessoes de usuario e refresh tokens
type SessionService struct {
	db     *sql.DB
	logger *zerolog.Logger
}

// NewSessionService cria uma nova instancia do servico de sessoes
func NewSessionService(db *sql.DB, logger *zerolog.Logger) *SessionService {
	return &SessionService{
		db:     db,
		logger: logger,
	}
}

// DeviceInfo informacoes do dispositivo do usuario
type DeviceInfo struct {
	Platform  string `json:"platform"`
	Browser   string `json:"browser"`
	OS        string `json:"os"`
	UserAgent string `json:"user_agent"`
}

// CreateSession cria uma nova sessao para o usuario
func (s *SessionService) CreateSession(ctx context.Context, userID string, c *gin.Context) (*models.UserSession, string, error) {
	// Gerar refresh token aleatorio
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return nil, "", fmt.Errorf("failed to generate refresh token: %w", err)
	}

	refreshToken := base64.URLEncoding.EncodeToString(tokenBytes)
	
	// Hash do token para armazenamento seguro
	hasher := sha256.New()
	hasher.Write([]byte(refreshToken))
	tokenHash := fmt.Sprintf("%x", hasher.Sum(nil))

	// Extrair informacoes do dispositivo
	deviceInfo := s.extractDeviceInfo(c)
	deviceInfoJSON, _ := json.Marshal(deviceInfo)

	// Criar sessao
	session := &models.UserSession{
		ID:               uuid.New().String(),
		UserID:           userID,
		RefreshTokenHash: tokenHash,
		DeviceInfo:       sql.NullString{String: string(deviceInfoJSON), Valid: true},
		IPAddress:        sql.NullString{String: s.getClientIP(c), Valid: true},
		UserAgent:        sql.NullString{String: c.GetHeader("User-Agent"), Valid: true},
		ExpiresAt:        time.Now().Add(30 * 24 * time.Hour), // 30 dias
		CreatedAt:        time.Now(),
		LastUsedAt:       time.Now(),
	}

	// Inserir no banco
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO user_sessions (id, user_id, refresh_token_hash, device_info, ip_address, user_agent, expires_at, created_at, last_used_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
	`, session.ID, session.UserID, session.RefreshTokenHash, session.DeviceInfo, session.IPAddress, session.UserAgent, session.ExpiresAt, session.CreatedAt, session.LastUsedAt)

	if err != nil {
		s.logger.Error().Err(err).Str("user_id", userID).Msg("Failed to create session")
		return nil, "", err
	}

	s.logger.Info().
		Str("user_id", userID).
		Str("session_id", session.ID).
		Str("ip", session.IPAddress.String).
		Msg("Session created")

	return session, refreshToken, nil
}

// ValidateRefreshToken valida um refresh token e retorna a sessao
func (s *SessionService) ValidateRefreshToken(ctx context.Context, refreshToken string) (*models.UserSession, error) {
	// Hash do token fornecido
	hasher := sha256.New()
	hasher.Write([]byte(refreshToken))
	tokenHash := fmt.Sprintf("%x", hasher.Sum(nil))

	// Buscar sessao no banco
	var session models.UserSession
	err := s.db.QueryRowContext(ctx, `
		SELECT id, user_id, refresh_token_hash, device_info, ip_address, user_agent, expires_at, created_at, last_used_at
		FROM user_sessions
		WHERE refresh_token_hash = $1 AND expires_at > NOW()
	`, tokenHash).Scan(
		&session.ID, &session.UserID, &session.RefreshTokenHash,
		&session.DeviceInfo, &session.IPAddress, &session.UserAgent,
		&session.ExpiresAt, &session.CreatedAt, &session.LastUsedAt,
	)

	if err == sql.ErrNoRows {
		s.logger.Warn().Str("token_hash", tokenHash[:16]+"...").Msg("Invalid refresh token")
		return nil, fmt.Errorf("invalid refresh token")
	}

	if err != nil {
		s.logger.Error().Err(err).Msg("Failed to validate refresh token")
		return nil, err
	}

	// Atualizar ultimo uso
	_, err = s.db.ExecContext(ctx, `
		UPDATE user_sessions SET last_used_at = NOW() WHERE id = $1
	`, session.ID)

	if err != nil {
		s.logger.Error().Err(err).Str("session_id", session.ID).Msg("Failed to update session last used")
		// Nao falhar por causa disso
	}

	return &session, nil
}

// RevokeSession revoga uma sessao especifica
func (s *SessionService) RevokeSession(ctx context.Context, sessionID string) error {
	result, err := s.db.ExecContext(ctx, `
		DELETE FROM user_sessions WHERE id = $1
	`, sessionID)

	if err != nil {
		s.logger.Error().Err(err).Str("session_id", sessionID).Msg("Failed to revoke session")
		return err
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return fmt.Errorf("session not found")
	}

	s.logger.Info().Str("session_id", sessionID).Msg("Session revoked")
	return nil
}

// RevokeUserSessions revoga todas as sessoes de um usuario
func (s *SessionService) RevokeUserSessions(ctx context.Context, userID string) error {
	result, err := s.db.ExecContext(ctx, `
		DELETE FROM user_sessions WHERE user_id = $1
	`, userID)

	if err != nil {
		s.logger.Error().Err(err).Str("user_id", userID).Msg("Failed to revoke user sessions")
		return err
	}

	rowsAffected, _ := result.RowsAffected()
	s.logger.Info().Str("user_id", userID).Int64("sessions_revoked", rowsAffected).Msg("User sessions revoked")

	return nil
}

// CleanExpiredSessions remove sessoes expiradas
func (s *SessionService) CleanExpiredSessions(ctx context.Context) error {
	result, err := s.db.ExecContext(ctx, `
		DELETE FROM user_sessions WHERE expires_at < NOW()
	`)

	if err != nil {
		s.logger.Error().Err(err).Msg("Failed to clean expired sessions")
		return err
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected > 0 {
		s.logger.Info().Int64("cleaned_sessions", rowsAffected).Msg("Cleaned expired sessions")
	}

	return nil
}

// GetUserSessions retorna todas as sessoes ativas de um usuario
func (s *SessionService) GetUserSessions(ctx context.Context, userID string) ([]models.UserSession, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id, user_id, refresh_token_hash, device_info, ip_address, user_agent, expires_at, created_at, last_used_at
		FROM user_sessions
		WHERE user_id = $1 AND expires_at > NOW()
		ORDER BY last_used_at DESC
	`, userID)

	if err != nil {
		s.logger.Error().Err(err).Str("user_id", userID).Msg("Failed to get user sessions")
		return nil, err
	}
	defer rows.Close()

	var sessions []models.UserSession
	for rows.Next() {
		var session models.UserSession
		err := rows.Scan(
			&session.ID, &session.UserID, &session.RefreshTokenHash,
			&session.DeviceInfo, &session.IPAddress, &session.UserAgent,
			&session.ExpiresAt, &session.CreatedAt, &session.LastUsedAt,
		)
		if err != nil {
			s.logger.Error().Err(err).Msg("Failed to scan session")
			continue
		}
		sessions = append(sessions, session)
	}

	return sessions, nil
}

// extractDeviceInfo extrai informacoes do dispositivo do request
func (s *SessionService) extractDeviceInfo(c *gin.Context) DeviceInfo {
	userAgent := c.GetHeader("User-Agent")
	
	// Parse simples do User-Agent (em producao, usar biblioteca especializada)
	platform := "unknown"
	browser := "unknown"
	os := "unknown"

	// Deteccao basica de plataforma
	switch {
	case contains(userAgent, "Mobile"):
		platform = "mobile"
	case contains(userAgent, "Tablet"):
		platform = "tablet"
	default:
		platform = "desktop"
	}

	// Deteccao basica de browser
	switch {
	case contains(userAgent, "Chrome"):
		browser = "chrome"
	case contains(userAgent, "Firefox"):
		browser = "firefox"
	case contains(userAgent, "Safari"):
		browser = "safari"
	case contains(userAgent, "Edge"):
		browser = "edge"
	}

	// Deteccao basica de OS
	switch {
	case contains(userAgent, "Windows"):
		os = "windows"
	case contains(userAgent, "Mac"):
		os = "macos"
	case contains(userAgent, "Linux"):
		os = "linux"
	case contains(userAgent, "Android"):
		os = "android"
	case contains(userAgent, "iOS"):
		os = "ios"
	}

	return DeviceInfo{
		Platform:  platform,
		Browser:   browser,
		OS:        os,
		UserAgent: userAgent,
	}
}

// getClientIP extrai o IP real do cliente
func (s *SessionService) getClientIP(c *gin.Context) string {
	// Verificar headers de proxy
	if ip := c.GetHeader("X-Forwarded-For"); ip != "" {
		if net.ParseIP(ip) != nil {
			return ip
		}
	}

	if ip := c.GetHeader("X-Real-IP"); ip != "" {
		if net.ParseIP(ip) != nil {
			return ip
		}
	}

	// Fallback
	ip, _, err := net.SplitHostPort(c.Request.RemoteAddr)
	if err != nil {
		return "unknown"
	}

	return ip
}

// contains verifica se uma string contem outra (case insensitive)
func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || 
		(len(s) > len(substr) && 
		 (s[:len(substr)] == substr || s[len(s)-len(substr):] == substr ||
		  findInString(s, substr))))
}

func findInString(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
