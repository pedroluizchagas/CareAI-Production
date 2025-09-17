package middleware

import (
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CORS configura o middleware de CORS
func CORS() gin.HandlerFunc {
	return cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:3001"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Length", "Content-Type", "Authorization", "X-Request-ID"},
		ExposeHeaders:    []string{"Content-Length", "X-Request-ID"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	})
}

// RequestID adiciona um ID único para cada requisição
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		requestID := c.GetHeader("X-Request-ID")
		if requestID == "" {
			requestID = uuid.New().String()
		}
		
		c.Header("X-Request-ID", requestID)
		c.Set("request_id", requestID)
		c.Next()
	}
}

// ErrorHandler middleware para tratamento centralizado de erros
func ErrorHandler() gin.HandlerFunc {
	return gin.CustomRecovery(func(c *gin.Context, recovered interface{}) {
		if err, ok := recovered.(string); ok {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error":      "Internal Server Error",
				"message":    "Something went wrong",
				"request_id": c.GetString("request_id"),
				"details":    err,
			})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error":      "Internal Server Error",
				"message":    "Something went wrong",
				"request_id": c.GetString("request_id"),
			})
		}
		
		c.Abort()
	})
}

// JSONError retorna um erro em formato JSON padronizado
func JSONError(c *gin.Context, statusCode int, message string, details ...string) {
	response := gin.H{
		"error":      http.StatusText(statusCode),
		"message":    message,
		"request_id": c.GetString("request_id"),
		"timestamp":  time.Now().Unix(),
	}
	
	if len(details) > 0 {
		response["details"] = details[0]
	}
	
	c.JSON(statusCode, response)
}

// JSONSuccess retorna uma resposta de sucesso padronizada
func JSONSuccess(c *gin.Context, data interface{}, message ...string) {
	response := gin.H{
		"success":    true,
		"data":       data,
		"request_id": c.GetString("request_id"),
		"timestamp":  time.Now().Unix(),
	}
	
	if len(message) > 0 {
		response["message"] = message[0]
	}
	
	c.JSON(http.StatusOK, response)
} 