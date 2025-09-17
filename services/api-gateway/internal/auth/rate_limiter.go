package auth

import (
	"context"
	"database/sql"
	"fmt"
	"net"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog"

	"api-gateway/internal/models"
)

// RateLimiterService gerencia rate limiting para autenticacao
type RateLimiterService struct {
	db     *sql.DB
	logger *zerolog.Logger
}

// NewRateLimiterService cria uma nova instancia do servico de rate limiting
func NewRateLimiterService(db *sql.DB, logger *zerolog.Logger) *RateLimiterService {
	return &RateLimiterService{
		db:     db,
		logger: logger,
	}
}

// RateLimitConfig configuracao de rate limiting
type RateLimitConfig struct {
	MaxAttempts    int           // Maximo de tentativas
	BlockDuration  time.Duration // Duracao do bloqueio
	WindowDuration time.Duration // Janela de tempo para reset
}

// DefaultAuthRateLimit configuracao padrao para endpoints de auth
var DefaultAuthRateLimit = RateLimitConfig{
	MaxAttempts:    5,                // 5 tentativas
	BlockDuration:  15 * time.Minute, // Bloqueio por 15 minutos
	WindowDuration: 5 * time.Minute,  // Reset a cada 5 minutos
}

// CheckRateLimit verifica se o IP/usuario esta dentro do limite
func (r *RateLimiterService) CheckRateLimit(ctx context.Context, key string, config RateLimitConfig) (bool, error) {
	// Buscar registro de rate limit existente
	var rateLimit models.RateLimit
	err := r.db.QueryRowContext(ctx, `
		SELECT id, key, attempts, blocked_until, created_at, updated_at
		FROM rate_limits WHERE key = $1
	`, key).Scan(
		&rateLimit.ID, &rateLimit.Key, &rateLimit.Attempts,
		&rateLimit.BlockedUntil, &rateLimit.CreatedAt, &rateLimit.UpdatedAt,
	)

	now := time.Now()

	if err == sql.ErrNoRows {
		// Primeiro acesso, criar registro
		rateLimit = models.RateLimit{
			ID:        uuid.New().String(),
			Key:       key,
			Attempts:  1,
			CreatedAt: now,
			UpdatedAt: now,
		}

		_, err = r.db.ExecContext(ctx, `
			INSERT INTO rate_limits (id, key, attempts, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5)
		`, rateLimit.ID, rateLimit.Key, rateLimit.Attempts, rateLimit.CreatedAt, rateLimit.UpdatedAt)

		if err != nil {
			r.logger.Error().Err(err).Str("key", key).Msg("Failed to create rate limit record")
			return false, err
		}

		return true, nil
	}

	if err != nil {
		r.logger.Error().Err(err).Str("key", key).Msg("Failed to query rate limit")
		return false, err
	}

	// Verificar se ainda esta bloqueado
	if rateLimit.BlockedUntil != nil && now.Before(*rateLimit.BlockedUntil) {
		r.logger.Warn().
			Str("key", key).
			Time("blocked_until", *rateLimit.BlockedUntil).
			Msg("Rate limit blocked")
		return false, nil
	}

	// Verificar se precisa resetar contador (janela de tempo expirou)
	if now.Sub(rateLimit.UpdatedAt) > config.WindowDuration {
		rateLimit.Attempts = 1
		rateLimit.BlockedUntil = nil
	} else {
		rateLimit.Attempts++
	}

	rateLimit.UpdatedAt = now

	// Verificar se excedeu o limite
	if rateLimit.Attempts > config.MaxAttempts {
		blockedUntil := now.Add(config.BlockDuration)
		rateLimit.BlockedUntil = &blockedUntil

		r.logger.Warn().
			Str("key", key).
			Int("attempts", rateLimit.Attempts).
			Time("blocked_until", blockedUntil).
			Msg("Rate limit exceeded, blocking")
	}

	// Atualizar registro
	_, err = r.db.ExecContext(ctx, `
		UPDATE rate_limits 
		SET attempts = $2, blocked_until = $3, updated_at = $4
		WHERE id = $1
	`, rateLimit.ID, rateLimit.Attempts, rateLimit.BlockedUntil, rateLimit.UpdatedAt)

	if err != nil {
		r.logger.Error().Err(err).Str("key", key).Msg("Failed to update rate limit")
		return false, err
	}

	return rateLimit.Attempts <= config.MaxAttempts, nil
}

// GetClientKey gera uma chave unica para o cliente (IP + User-Agent)
func (r *RateLimiterService) GetClientKey(c *gin.Context) string {
	ip := r.getClientIP(c)
	userAgent := c.GetHeader("User-Agent")
	if userAgent == "" {
		userAgent = "unknown"
	}

	// Limitar tamanho do User-Agent para evitar chaves muito longas
	if len(userAgent) > 100 {
		userAgent = userAgent[:100]
	}

	return fmt.Sprintf("ip:%s:ua:%s", ip, userAgent)
}

// GetUserKey gera uma chave baseada no usuario (para depois do login)
func (r *RateLimiterService) GetUserKey(userID string) string {
	return fmt.Sprintf("user:%s", userID)
}

// getClientIP extrai o IP real do cliente considerando proxies
func (r *RateLimiterService) getClientIP(c *gin.Context) string {
	// Verificar headers de proxy
	if ip := c.GetHeader("X-Forwarded-For"); ip != "" {
		// X-Forwarded-For pode conter multiplos IPs separados por virgula
		// O primeiro eh o IP original do cliente
		if net.ParseIP(ip) != nil {
			return ip
		}
	}

	if ip := c.GetHeader("X-Real-IP"); ip != "" {
		if net.ParseIP(ip) != nil {
			return ip
		}
	}

	if ip := c.GetHeader("X-Forwarded-IP"); ip != "" {
		if net.ParseIP(ip) != nil {
			return ip
		}
	}

	// Fallback para IP da conexao
	ip, _, err := net.SplitHostPort(c.Request.RemoteAddr)
	if err != nil {
		return "unknown"
	}

	return ip
}

// CleanExpiredRecords remove registros de rate limit expirados
func (r *RateLimiterService) CleanExpiredRecords(ctx context.Context) error {
	result, err := r.db.ExecContext(ctx, `
		UPDATE rate_limits 
		SET attempts = 0, blocked_until = NULL, updated_at = NOW()
		WHERE blocked_until IS NOT NULL AND blocked_until < NOW()
	`)

	if err != nil {
		r.logger.Error().Err(err).Msg("Failed to clean expired rate limits")
		return err
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected > 0 {
		r.logger.Info().Int64("cleaned_records", rowsAffected).Msg("Cleaned expired rate limit records")
	}

	return nil
}

// RateLimitMiddleware middleware para aplicar rate limiting
func (r *RateLimiterService) RateLimitMiddleware(config RateLimitConfig) gin.HandlerFunc {
	return func(c *gin.Context) {
		key := r.GetClientKey(c)

		allowed, err := r.CheckRateLimit(c.Request.Context(), key, config)
		if err != nil {
			r.logger.Error().Err(err).Str("key", key).Msg("Rate limit check failed")
			c.JSON(500, gin.H{"error": "Internal server error"})
			c.Abort()
			return
		}

		if !allowed {
			// Adicionar headers informativos
			c.Header("X-RateLimit-Limit", strconv.Itoa(config.MaxAttempts))
			c.Header("X-RateLimit-Remaining", "0")
			c.Header("Retry-After", strconv.Itoa(int(config.BlockDuration.Seconds())))

			c.JSON(429, gin.H{
				"error":   "Too many requests",
				"message": "Rate limit exceeded. Please try again later.",
				"retry_after_seconds": int(config.BlockDuration.Seconds()),
			})
			c.Abort()
			return
		}

		c.Next()
	}
}
