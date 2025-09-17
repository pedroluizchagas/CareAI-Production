package config

import (
	"os"
)

// Config estrutura de configuração da aplicação
type Config struct {
	Environment  string
	Port         string
	DatabaseURL  string
	JWTSecret    string
	NLUServiceURL string
	ChatServiceURL string
}

// Load carrega as configurações das variáveis de ambiente
func Load() *Config {
	return &Config{
		Environment:    getEnv("ENVIRONMENT", "development"),
		Port:           getEnv("PORT", "8080"),
		DatabaseURL:    getEnv("DATABASE_URL", "postgres://localhost/careai_dev?sslmode=disable"),
		JWTSecret:      getEnv("JWT_SECRET", "your-secret-key-change-in-production"),
		NLUServiceURL:  getEnv("NLU_SERVICE_URL", "http://localhost:5000"),
		ChatServiceURL: getEnv("CHAT_SERVICE_URL", "http://localhost:8081"),
	}
}

// getEnv retorna uma variável de ambiente ou um valor padrão
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
} 