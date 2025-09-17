package handlers

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"
)

// HealthHandler manipula as rotas de health check
type HealthHandler struct {
	db     *sql.DB
	logger *zerolog.Logger
}

// NewHealthHandler cria uma nova instância do handler de health
func NewHealthHandler(db *sql.DB, logger *zerolog.Logger) *HealthHandler {
	return &HealthHandler{
		db:     db,
		logger: logger,
	}
}

// HealthCheck retorna o status da aplicação e dependências
func (h *HealthHandler) HealthCheck(c *gin.Context) {
	startTime := time.Now()
	
	// Verificar conexão com o banco de dados
	dbStatus := "healthy"
	var dbLatency time.Duration
	
	if h.db != nil {
		dbStart := time.Now()
		if err := h.db.Ping(); err != nil {
			h.logger.Error().Err(err).Msg("Database health check failed")
			dbStatus = "unhealthy"
		}
		dbLatency = time.Since(dbStart)
	} else {
		dbStatus = "unavailable"
	}
	
	// Status geral da aplicação
	appStatus := "healthy"
	if dbStatus != "healthy" {
		appStatus = "degraded"
	}
	
	totalLatency := time.Since(startTime)
	
	response := gin.H{
		"status":    appStatus,
		"timestamp": time.Now().UTC().Format(time.RFC3339),
		"version":   "1.0.0",
		"service":   "careai-api-gateway",
		"uptime":    time.Since(startTime).String(),
		"checks": gin.H{
			"database": gin.H{
				"status":  dbStatus,
				"latency": dbLatency.String(),
			},
		},
		"latency": totalLatency.String(),
	}
	
	statusCode := http.StatusOK
	if appStatus != "healthy" {
		statusCode = http.StatusServiceUnavailable
	}
	
	h.logger.Info().
		Str("status", appStatus).
		Str("db_status", dbStatus).
		Dur("latency", totalLatency).
		Msg("Health check performed")
	
	c.JSON(statusCode, response)
}

// Readiness verifica se a aplicação está pronta para receber tráfego
func (h *HealthHandler) Readiness(c *gin.Context) {
	// Verificações mais rigorosas para readiness
	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"status":  "not_ready",
			"reason":  "database not initialized",
			"timestamp": time.Now().UTC().Format(time.RFC3339),
		})
		return
	}
	
	// Verificar se conseguimos executar uma query simples
	if err := h.db.Ping(); err != nil {
		h.logger.Error().Err(err).Msg("Database readiness check failed")
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"status":  "not_ready",
			"reason":  "database not accessible",
			"timestamp": time.Now().UTC().Format(time.RFC3339),
		})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{
		"status":    "ready",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
		"service":   "careai-api-gateway",
	})
}

// Liveness verifica se a aplicação está viva (para Kubernetes)
func (h *HealthHandler) Liveness(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":    "alive",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
		"service":   "careai-api-gateway",
	})
} 