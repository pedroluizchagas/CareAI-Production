package main

import (
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"

	"api-gateway/internal/config"
	"api-gateway/internal/database"
	"api-gateway/internal/middleware"
	"api-gateway/internal/routes"
)

func main() {
	// Configurar logger
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	logger := zerolog.New(os.Stdout).With().Timestamp().Logger()

	// Carregar variáveis de ambiente
	if err := godotenv.Load(); err != nil {
		logger.Info().Msg("No .env file found")
	}

	// Carregar configuração
	cfg := config.Load()
	
	// Configurar modo do Gin
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Conectar ao banco de dados
	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		logger.Fatal().Err(err).Msg("Failed to connect to database")
	}
	defer db.Close()

	// Executar migrações
	if err := database.RunMigrations(cfg.DatabaseURL); err != nil {
		logger.Fatal().Err(err).Msg("Failed to run migrations")
	}

	// Configurar router
	router := gin.New()
	
	// Middleware global
	router.Use(gin.Logger())
	router.Use(gin.Recovery())
	router.Use(middleware.CORS())
	router.Use(middleware.RequestID())
	router.Use(middleware.ErrorHandler())

	// Configurar rotas (inclui health check)
	routes.SetupRoutes(router, db, &logger)

	// Iniciar servidor
	port := cfg.Port
	if port == "" {
		port = "8080"
	}

	logger.Info().Str("port", port).Msg("Starting server")
	if err := router.Run(":" + port); err != nil {
		logger.Fatal().Err(err).Msg("Failed to start server")
	}
} 