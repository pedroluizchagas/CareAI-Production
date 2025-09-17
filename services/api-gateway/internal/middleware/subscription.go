package middleware

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// SubscriptionLevel representa os níveis de assinatura
type SubscriptionLevel int

const (
	LevelFree SubscriptionLevel = iota
	LevelPro
	LevelBusiness
)

// UserSubscription representa a assinatura de um usuário do banco
type UserSubscription struct {
	ID                 string    `db:"id"`
	UserID             string    `db:"user_id"`
	PlanID             string    `db:"plan_id"`
	Status             string    `db:"status"`
	CurrentPeriodEnd   time.Time `db:"current_period_end"`
	CancelAtPeriodEnd  bool      `db:"cancel_at_period_end"`
}

// UsageLimits representa os limites de uso de um plano
type UsageLimits struct {
	WhisperMinutes int // Minutos de Whisper por mês
	GPTTokens      int // Tokens GPT-4o por mês
	AIAgents       int // Número de agentes IA
	MaxStorage     int // GB de armazenamento
}

// SubscriptionMiddleware gerencia verificações de assinatura
type SubscriptionMiddleware struct {
	db *sql.DB
}

// NewSubscriptionMiddleware cria nova instância do middleware
func NewSubscriptionMiddleware(db *sql.DB) *SubscriptionMiddleware {
	return &SubscriptionMiddleware{db: db}
}

// RequireSubscription middleware que exige nível mínimo de assinatura
func (sm *SubscriptionMiddleware) RequireSubscription(minLevel SubscriptionLevel) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Extrai user_id do token JWT
		userID, exists := c.Get("user_id")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"error":   "Token de autenticação inválido",
			})
			c.Abort()
			return
		}

		userIDStr, ok := userID.(string)
		if !ok {
			c.JSON(http.StatusUnauthorized, gin.H{
				"success": false,
				"error":   "ID de usuário inválido",
			})
			c.Abort()
			return
		}

		// Busca assinatura do usuário
		subscription, err := sm.getUserSubscription(userIDStr)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "Erro ao verificar assinatura",
			})
			c.Abort()
			return
		}

		// Verifica se a assinatura é válida
		if !sm.isValidSubscription(subscription) {
			c.JSON(http.StatusPaymentRequired, gin.H{
				"success": false,
				"error":   "Assinatura inválida ou expirada",
				"code":    "SUBSCRIPTION_REQUIRED",
				"details": gin.H{
					"current_plan": subscription.PlanID,
					"status":       subscription.Status,
					"upgrade_url":  "/api/stripe/plans",
				},
			})
			c.Abort()
			return
		}

		// Verifica se o nível da assinatura é suficiente
		currentLevel := sm.getSubscriptionLevel(subscription.PlanID)
		if currentLevel < minLevel {
			requiredPlan := sm.getLevelName(minLevel)
			c.JSON(http.StatusPaymentRequired, gin.H{
				"success": false,
				"error":   "Funcionalidade disponível apenas para planos " + requiredPlan + " ou superior",
				"code":    "UPGRADE_REQUIRED",
				"details": gin.H{
					"current_plan":  subscription.PlanID,
					"required_plan": requiredPlan,
					"upgrade_url":   "/api/stripe/plans",
				},
			})
			c.Abort()
			return
		}

		// Adiciona informações da assinatura ao contexto
		c.Set("subscription", subscription)
		c.Set("subscription_level", currentLevel)
		c.Next()
	}
}

// RequireProPlan middleware que exige plano Pro ou superior
func (sm *SubscriptionMiddleware) RequireProPlan() gin.HandlerFunc {
	return sm.RequireSubscription(LevelPro)
}

// RequireBusinessPlan middleware que exige plano Business
func (sm *SubscriptionMiddleware) RequireBusinessPlan() gin.HandlerFunc {
	return sm.RequireSubscription(LevelBusiness)
}

// CheckUsageLimits middleware que verifica limites de uso
func (sm *SubscriptionMiddleware) CheckUsageLimits(resourceType string) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID, _ := c.Get("user_id")
		userIDStr := userID.(string)

		subscription, err := sm.getUserSubscription(userIDStr)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"success": false,
				"error":   "Erro ao verificar limites de uso",
			})
			c.Abort()
			return
		}

		// Verifica limites específicos por tipo de recurso
		switch resourceType {
		case "tasks":
			if !sm.canCreateMoreTasks(userIDStr, subscription) {
				c.JSON(http.StatusPaymentRequired, gin.H{
					"success": false,
					"error":   "Limite de tarefas atingido para seu plano",
					"code":    "USAGE_LIMIT_EXCEEDED",
					"details": gin.H{
						"resource":    "tasks",
						"current_plan": subscription.PlanID,
						"upgrade_url": "/api/stripe/plans",
					},
				})
				c.Abort()
				return
			}
		case "storage":
			if !sm.canUseMoreStorage(userIDStr, subscription) {
				c.JSON(http.StatusPaymentRequired, gin.H{
					"success": false,
					"error":   "Limite de armazenamento atingido para seu plano",
					"code":    "STORAGE_LIMIT_EXCEEDED",
					"details": gin.H{
						"resource":    "storage",
						"current_plan": subscription.PlanID,
						"upgrade_url": "/api/stripe/plans",
					},
				})
				c.Abort()
				return
			}
		}

		c.Next()
	}
}

// AddSubscriptionInfo middleware que adiciona informações da assinatura ao contexto
func (sm *SubscriptionMiddleware) AddSubscriptionInfo() gin.HandlerFunc {
	return func(c *gin.Context) {
		userID, exists := c.Get("user_id")
		if !exists {
			c.Next()
			return
		}

		userIDStr, ok := userID.(string)
		if !ok {
			c.Next()
			return
		}

		subscription, err := sm.getUserSubscription(userIDStr)
		if err == nil {
			c.Set("subscription", subscription)
			c.Set("subscription_level", sm.getSubscriptionLevel(subscription.PlanID))
		}

		c.Next()
	}
}

// Métodos auxiliares
func (sm *SubscriptionMiddleware) getUserSubscription(userID string) (*UserSubscription, error) {
	query := `
		SELECT id, user_id, plan_id, status, current_period_end, cancel_at_period_end
		FROM subscriptions 
		WHERE user_id = $1 AND status IN ('active', 'trialing')
		ORDER BY created_at DESC
		LIMIT 1
	`

	var subscription UserSubscription
	err := sm.db.QueryRow(query, userID).Scan(
		&subscription.ID,
		&subscription.UserID,
		&subscription.PlanID,
		&subscription.Status,
		&subscription.CurrentPeriodEnd,
		&subscription.CancelAtPeriodEnd,
	)

	if err == sql.ErrNoRows {
		// Se não tem assinatura ativa, retorna erro (sem plano gratuito)
		return nil, fmt.Errorf("usuário não possui assinatura ativa")
	}

	if err != nil {
		return nil, err
	}

	return &subscription, nil
}

func (sm *SubscriptionMiddleware) isValidSubscription(subscription *UserSubscription) bool {
	// Sem plano gratuito - apenas assinatura paga ou trial
	if subscription.PlanID != "essential" {
		return false // Apenas plano Essential é válido
	}

	// Verifica se está ativa ou em trial
	if subscription.Status != "active" && subscription.Status != "trialing" {
		return false
	}

	// Verifica se não expirou
	if time.Now().After(subscription.CurrentPeriodEnd) {
		return false
	}

	return true
}

func (sm *SubscriptionMiddleware) getSubscriptionLevel(planID string) SubscriptionLevel {
	switch strings.ToLower(planID) {
	case "essential":
		return LevelPro // Plano Essential tem nível Pro
	default:
		return LevelFree // Usuários sem assinatura (modo trial expirado)
	}
}

// getUsageLimits retorna os limites de uso para um plano
func (sm *SubscriptionMiddleware) getUsageLimits(planID string) UsageLimits {
	switch strings.ToLower(planID) {
	case "essential":
		return UsageLimits{
			WhisperMinutes: 30,    // 30 minutos/mês
			GPTTokens:      60000, // 60k tokens/mês
			AIAgents:       1,     // 1 agente IA
			MaxStorage:     10,    // 10GB
		}
	default:
		return UsageLimits{
			WhisperMinutes: 0,  // Sem acesso
			GPTTokens:      0,  // Sem acesso
			AIAgents:       0,  // Sem acesso
			MaxStorage:     0,  // Sem acesso
		}
	}
}

func (sm *SubscriptionMiddleware) getLevelName(level SubscriptionLevel) string {
	switch level {
	case LevelPro:
		return "Pro"
	case LevelBusiness:
		return "Business"
	default:
		return "Free"
	}
}

func (sm *SubscriptionMiddleware) canCreateMoreTasks(userID string, subscription *UserSubscription) bool {
	// Plano Essential: tarefas ilimitadas
	if subscription.PlanID == "essential" {
		return true
	}

	// Sem assinatura: não pode criar tarefas
	return false
}

func (sm *SubscriptionMiddleware) canUseMoreStorage(userID string, subscription *UserSubscription) bool {
	// TODO: Implementar verificação de armazenamento
	// Por enquanto, sempre permite (será implementado quando tivermos upload de arquivos)
	return true
}

// ExtractUserIDFromToken extrai user_id do token JWT
func ExtractUserIDFromToken(c *gin.Context) (string, error) {
	authHeader := c.GetHeader("Authorization")
	if authHeader == "" {
		return "", errors.New("token não fornecido")
	}

	tokenString := strings.TrimPrefix(authHeader, "Bearer ")
	if tokenString == authHeader {
		return "", errors.New("formato de token inválido")
	}

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return []byte("your-secret-key"), nil // TODO: Usar chave real do config
	})

	if err != nil {
		return "", err
	}

	if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
		if userID, exists := claims["user_id"]; exists {
			return userID.(string), nil
		}
	}

	return "", errors.New("user_id não encontrado no token")
} 