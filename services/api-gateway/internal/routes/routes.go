package routes

import (
	"database/sql"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"

	"api-gateway/internal/auth"
	"api-gateway/internal/config"
	"api-gateway/internal/handlers"
)

// SetupRoutes configura todas as rotas da aplicação
func SetupRoutes(router *gin.Engine, db *sql.DB, logger *zerolog.Logger) {
	cfg := config.Load()
	
	// Inicializar serviços
	jwtService := auth.NewJWTService(cfg.JWTSecret)
	
	// Inicializar handlers implementados
	healthHandler := handlers.NewHealthHandler(db, logger)
	authHandler := handlers.NewAuthHandlerEnhanced(db, jwtService, logger)
	userHandler := handlers.NewUserHandler(db, logger)
	taskHandler := handlers.NewTaskHandler(db, logger)
	noteHandler := handlers.NewNoteHandler(db, logger)
	goalHandler := handlers.NewGoalHandler(db)
	eventHandler := handlers.NewEventHandler(db)
	financeHandler := handlers.NewFinanceHandler(db)
	chatHandler := handlers.NewChatHandler(db)
	settingsHandler := handlers.NewSettingsHandler(db)
	stripeHandler := handlers.NewStripeHandler()
	
	// Health Check Routes (público, sem autenticação)
	router.GET("/health", healthHandler.HealthCheck)
	router.GET("/health/readiness", healthHandler.Readiness)
	router.GET("/health/liveness", healthHandler.Liveness)
	
	// Grupo de rotas públicas (sem autenticação)
	public := router.Group("/api")
	{
		// Autenticação
		auth := public.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.POST("/refresh", authHandler.RefreshToken)
			auth.POST("/reset-password", authHandler.ResetPassword) // Temporario para corrigir hashes corrompidos
		}
		
		// Stripe - Rotas públicas para webhooks
		stripe := public.Group("/stripe")
		{
			stripe.POST("/webhook", stripeHandler.HandleWebhook)
			stripe.GET("/plans", stripeHandler.GetPlans)
		}
	}
	
	// Grupo de rotas protegidas (com autenticação)
	protected := router.Group("/api")
	protected.Use(jwtService.AuthMiddleware())
	{
		// Logout (requer autenticação)
		protected.DELETE("/auth/logout", authHandler.Logout)
		
		// Usuários - Implementado
		users := protected.Group("/users")
		{
			users.GET("/profile", userHandler.GetProfile)
			users.PUT("/profile", userHandler.UpdateProfile)
			users.GET("/stats", userHandler.GetStats)
		}
		
		// Tarefas - Implementado
		tasks := protected.Group("/tasks")
		{
			tasks.GET("", taskHandler.GetTasks)
			tasks.POST("", taskHandler.CreateTask)
			tasks.GET("/:id", taskHandler.GetTask)
			tasks.PUT("/:id", taskHandler.UpdateTask)
			tasks.DELETE("/:id", taskHandler.DeleteTask)
			tasks.PATCH("/:id/complete", taskHandler.ToggleComplete)
		}
		
		// Notas - Implementado
		notes := protected.Group("/notes")
		{
			notes.GET("", noteHandler.GetNotes)
			notes.POST("", noteHandler.CreateNote)
			notes.GET("/:id", noteHandler.GetNote)
			notes.PUT("/:id", noteHandler.UpdateNote)
			notes.DELETE("/:id", noteHandler.DeleteNote)
			notes.PATCH("/:id/favorite", noteHandler.ToggleFavorite)
		}
		
		// Metas - Implementado
		goals := protected.Group("/goals")
		{
			goals.GET("", goalHandler.GetGoals)
			goals.POST("", goalHandler.CreateGoal)
			goals.GET("/:id", goalHandler.GetGoal)
			goals.PUT("/:id", goalHandler.UpdateGoal)
			goals.DELETE("/:id", goalHandler.DeleteGoal)
			goals.PATCH("/:id/progress", goalHandler.UpdateProgress)
		}
		
		// Eventos - Implementado
		events := protected.Group("/events")
		{
			events.GET("", eventHandler.GetEvents)
			events.POST("", eventHandler.CreateEvent)
			events.GET("/:id", eventHandler.GetEvent)
			events.PUT("/:id", eventHandler.UpdateEvent)
			events.DELETE("/:id", eventHandler.DeleteEvent)
		}
		
		// Finanças - Implementado
		finances := protected.Group("/finances")
		{
			// Transações
			transactions := finances.Group("/transactions")
			{
				transactions.GET("", financeHandler.GetTransactions)
				transactions.POST("", financeHandler.CreateTransaction)
				transactions.GET("/:id", financeHandler.GetTransaction)
				transactions.PUT("/:id", financeHandler.UpdateTransaction)
				transactions.DELETE("/:id", financeHandler.DeleteTransaction)
			}
			
			// Orçamentos
			budgets := finances.Group("/budgets")
			{
				budgets.GET("", financeHandler.GetBudgets)
				budgets.POST("", financeHandler.CreateBudget)
				budgets.PUT("/:id", financeHandler.UpdateBudget)
				budgets.DELETE("/:id", financeHandler.DeleteBudget)
			}
		}
		
		// Chat - Implementado
		chat := protected.Group("/chat")
		{
			chat.GET("/conversations", chatHandler.GetConversations)
			chat.POST("/conversations", chatHandler.CreateConversation)
			chat.GET("/conversations/:id", chatHandler.GetConversation)
			chat.PUT("/conversations/:id", chatHandler.UpdateConversation)
			chat.DELETE("/conversations/:id", chatHandler.DeleteConversation)
			chat.POST("/conversations/:id/messages", chatHandler.CreateMessage)
			chat.GET("/conversations/:id/messages", chatHandler.GetMessages)
		}
		
		// Configurações - Implementado
		settings := protected.Group("/settings")
		{
			settings.GET("", settingsHandler.GetSettings)
			settings.POST("", settingsHandler.CreateSettings)
			settings.PUT("", settingsHandler.UpdateSettings)
			settings.POST("/reset", settingsHandler.ResetSettings)
		}
		
		// Stripe - Assinaturas e Pagamentos
		billing := protected.Group("/billing")
		{
			billing.POST("/checkout", stripeHandler.CreateCheckoutSession)
			billing.GET("/subscription/:user_id", stripeHandler.GetUserSubscription)
			billing.DELETE("/subscription/:user_id", stripeHandler.CancelSubscription)
			billing.GET("/portal/:user_id", stripeHandler.GetBillingPortalURL)
		}
	}
	
	// Rotas para desenvolvimento/debug (apenas em desenvolvimento)
	if cfg.Environment == "development" {
		debug := router.Group("/debug")
		{
			debug.GET("/routes", func(c *gin.Context) {
				routes := router.Routes()
				c.JSON(200, gin.H{
					"total_routes": len(routes),
					"routes":       routes,
				})
			})
		}
	}
} 