// CareAI Chat Gateway - POC
// WebSocket server para comunicação em tempo real
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
)

// Message representa uma mensagem do chat
type Message struct {
	ID           string    `json:"id"`
	UserID       string    `json:"user_id"`
	Content      string    `json:"content"`
	Type         string    `json:"type"` // text, voice, system
	Timestamp    time.Time `json:"timestamp"`
	CorrelationID string   `json:"correlation_id"`
}

// Response representa uma resposta do sistema
type Response struct {
	ID           string    `json:"id"`
	Content      string    `json:"content"`
	Type         string    `json:"type"`
	Intent       string    `json:"intent,omitempty"`
	Confidence   float64   `json:"confidence,omitempty"`
	Timestamp    time.Time `json:"timestamp"`
	CorrelationID string   `json:"correlation_id"`
	Suggestions  []string  `json:"suggestions,omitempty"`
}

// NLURequest representa uma requisição para o NLU Pipeline
type NLURequest struct {
	UserID       string            `json:"user_id"`
	Content      string            `json:"content"`
	Type         string            `json:"type"`
	CorrelationID string           `json:"correlation_id"`
	Context      map[string]interface{} `json:"context,omitempty"`
}

// NLUResponse representa uma resposta do NLU Pipeline
type NLUResponse struct {
	Intent       string            `json:"intent"`
	Confidence   float64           `json:"confidence"`
	Entities     map[string]interface{} `json:"entities"`
	Response     string            `json:"response"`
	Suggestions  []string          `json:"suggestions"`
	CorrelationID string           `json:"correlation_id"`
}

// NLUClient cliente para comunicação com o NLU Pipeline
type NLUClient struct {
	baseURL    string
	httpClient *http.Client
}

// NewNLUClient cria um novo cliente NLU
func NewNLUClient(baseURL string) *NLUClient {
	return &NLUClient{
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// ProcessMessage envia mensagem para o NLU Pipeline
func (n *NLUClient) ProcessMessage(ctx context.Context, req NLURequest) (*NLUResponse, error) {
	// Serializa requisição
	jsonData, err := json.Marshal(req)
	if err != nil {
		return nil, fmt.Errorf("erro ao serializar requisição: %w", err)
	}

	// Cria requisição HTTP
	httpReq, err := http.NewRequestWithContext(ctx, "POST", n.baseURL+"/process", bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, fmt.Errorf("erro ao criar requisição HTTP: %w", err)
	}

	httpReq.Header.Set("Content-Type", "application/json")

	// Envia requisição
	resp, err := n.httpClient.Do(httpReq)
	if err != nil {
		return nil, fmt.Errorf("erro ao enviar requisição: %w", err)
	}
	defer resp.Body.Close()

	// Verifica status code
	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("erro HTTP %d: %s", resp.StatusCode, string(body))
	}

	// Parse da resposta
	var nluResp NLUResponse
	if err := json.NewDecoder(resp.Body).Decode(&nluResp); err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta: %w", err)
	}

	return &nluResp, nil
}

// Global NLU client
var nluClient *NLUClient

// WebSocket upgrader
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // TODO: Implementar validação de origem segura
	},
}

// Client representa uma conexão WebSocket
type Client struct {
	ID     string
	UserID string
	Conn   *websocket.Conn
	Send   chan []byte
	Hub    *Hub
}

// Hub gerencia as conexões ativas
type Hub struct {
	clients    map[*Client]bool
	broadcast  chan []byte
	register   chan *Client
	unregister chan *Client
}

// Métricas Prometheus
var (
	activeConnections = prometheus.NewGauge(prometheus.GaugeOpts{
		Name: "chat_active_connections",
		Help: "Número de conexões WebSocket ativas",
	})
	
	messagesTotal = prometheus.NewCounterVec(prometheus.CounterOpts{
		Name: "chat_messages_total",
		Help: "Total de mensagens processadas",
	}, []string{"type", "status"})
	
	messageProcessingDuration = prometheus.NewHistogramVec(prometheus.HistogramOpts{
		Name: "chat_message_processing_duration_seconds",
		Help: "Duração do processamento de mensagens",
	}, []string{"type"})
	
	actionsExecuted = prometheus.NewCounterVec(prometheus.CounterOpts{
		Name: "chat_actions_executed_total",
		Help: "Total de ações executadas pelo chat",
	}, []string{"action_type", "status"})
)

// Cliente API global para integração com API Gateway
var apiClient *APIClient

// Audio Handler global para processamento de áudio
var audioHandler *AudioHandler

func init() {
	prometheus.MustRegister(activeConnections)
	prometheus.MustRegister(messagesTotal)
	prometheus.MustRegister(messageProcessingDuration)
	prometheus.MustRegister(actionsExecuted)
	
	// Inicializa API Client
	apiBaseURL := os.Getenv("API_GATEWAY_URL")
	if apiBaseURL == "" {
		apiBaseURL = "http://localhost:8080" // Fallback para desenvolvimento
	}
	apiClient = NewAPIClient(apiBaseURL)
	
	// Inicializa Audio Handler
	nluServiceURL := os.Getenv("NLU_SERVICE_URL")
	if nluServiceURL == "" {
		nluServiceURL = "http://localhost:8000" // Fallback para desenvolvimento
	}
	audioHandler = NewAudioHandler(nluServiceURL)
}

// NewHub cria um novo hub
func NewHub() *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		broadcast:  make(chan []byte),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

// Run executa o hub
func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
			activeConnections.Inc()
			log.Printf("Cliente %s conectado. Total: %d", client.ID, len(h.clients))
			
		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.Send)
				activeConnections.Dec()
				log.Printf("Cliente %s desconectado. Total: %d", client.ID, len(h.clients))
			}
			
		case message := <-h.broadcast:
			for client := range h.clients {
				select {
				case client.Send <- message:
				default:
					delete(h.clients, client)
					close(client.Send)
				}
			}
		}
	}
}

// readPump lê mensagens do WebSocket
func (c *Client) readPump() {
	defer func() {
		c.Hub.unregister <- c
		c.Conn.Close()
	}()

	c.Conn.SetReadLimit(512)
	c.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	c.Conn.SetPongHandler(func(string) error {
		c.Conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	for {
		_, messageBytes, err := c.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("Erro WebSocket: %v", err)
			}
			break
		}

		// Tenta parsear como mensagem de texto primeiro
		var msg Message
		if err := json.Unmarshal(messageBytes, &msg); err == nil && msg.Type != "audio" {
			// Processa mensagem de texto
			go c.processMessage(msg)
			continue
		}
		
		// Tenta parsear como mensagem de áudio
		var audioMsg AudioMessage
		if err := json.Unmarshal(messageBytes, &audioMsg); err == nil && audioMsg.Type == "audio" {
			// Processa mensagem de áudio
			go c.processAudioMessage(audioMsg)
			continue
		}
		
		log.Printf("Erro ao parsear mensagem (nem texto nem áudio): %v", err)
	}
}

// writePump escreve mensagens para o WebSocket
func (c *Client) writePump() {
	ticker := time.NewTicker(54 * time.Second)
	defer func() {
		ticker.Stop()
		c.Conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.Send:
			c.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.Conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			// Adiciona mensagens enfileiradas
			n := len(c.Send)
			for i := 0; i < n; i++ {
				w.Write([]byte{'\n'})
				w.Write(<-c.Send)
			}

			if err := w.Close(); err != nil {
				return
			}
			
		case <-ticker.C:
			c.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// processMessage processa uma mensagem recebida
func (c *Client) processMessage(msg Message) {
	start := time.Now()
	ctx := context.Background()
	
	// Cria span para tracing
	tracer := otel.Tracer("chat-gateway")
	ctx, span := tracer.Start(ctx, "processMessage")
	defer span.End()
	
	span.SetAttributes(
		attribute.String("user.id", msg.UserID),
		attribute.String("message.type", msg.Type),
		attribute.String("correlation.id", msg.CorrelationID),
	)

	log.Printf("Processando mensagem: %s do usuário %s", msg.Content, msg.UserID)

	// Processa com NLU Pipeline real
	response, err := c.processWithNLU(ctx, msg)
	if err != nil {
		log.Printf("Erro no processamento NLU: %v", err)
		// Fallback para resposta de erro
		response = Response{
			ID:           generateID(),
			Content:      "Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.",
			Type:         "text",
			Intent:       "error",
			Confidence:   0.0,
			Timestamp:    time.Now(),
			CorrelationID: msg.CorrelationID,
			Suggestions:  []string{"Tentar novamente", "Falar com suporte"},
		}
		messagesTotal.WithLabelValues(msg.Type, "error").Inc()
	} else {
		messagesTotal.WithLabelValues(msg.Type, "processed").Inc()
	}

	// Envia resposta
	responseBytes, _ := json.Marshal(response)
	c.Send <- responseBytes

	// Métricas
	messageProcessingDuration.WithLabelValues(msg.Type).Observe(time.Since(start).Seconds())
}

// processWithNLU processa a mensagem usando o NLU Pipeline real
func (c *Client) processWithNLU(ctx context.Context, msg Message) (Response, error) {
	// Timeout específico para NLU
	nluCtx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()

	// Prepara requisição para NLU
	nluReq := NLURequest{
		UserID:       msg.UserID,
		Content:      msg.Content,
		Type:         msg.Type,
		CorrelationID: msg.CorrelationID,
		Context:      map[string]interface{}{
			"timestamp": msg.Timestamp.Unix(),
			"client_id": c.ID,
		},
	}

	// Chama NLU Pipeline
	nluResp, err := nluClient.ProcessMessage(nluCtx, nluReq)
	if err != nil {
		return Response{}, fmt.Errorf("erro na chamada NLU: %w", err)
	}

	log.Printf("NLU processou mensagem: intent=%s, confidence=%.2f", nluResp.Intent, nluResp.Confidence)

	// Verifica se deve executar ação baseada no intent e confidence
	response := Response{
		ID:           generateID(),
		Content:      nluResp.Response,
		Type:         "text",
		Intent:       nluResp.Intent,
		Confidence:   nluResp.Confidence,
		Timestamp:    time.Now(),
		CorrelationID: nluResp.CorrelationID,
		Suggestions:  nluResp.Suggestions,
	}

	// 🚀 NOVA FUNCIONALIDADE: Action Execution
	if c.shouldExecuteAction(nluResp.Intent, nluResp.Confidence) {
		actionResult := c.executeAction(nluResp.Intent, nluResp.Entities, msg.Content, msg.UserID)
		
		if actionResult.Success {
			// Substitui a resposta do NLU pela confirmação da ação executada
			response.Content = actionResult.Message
			actionsExecuted.WithLabelValues(actionResult.ActionType, "success").Inc()
			
			log.Printf("Ação executada com sucesso: %s", actionResult.ActionType)
		} else {
			// Mantém resposta do NLU e adiciona informação do erro
			response.Content = fmt.Sprintf("%s\n\n❌ Erro ao executar ação: %s", nluResp.Response, actionResult.Error)
			actionsExecuted.WithLabelValues(actionResult.ActionType, "error").Inc()
			
			log.Printf("Erro ao executar ação %s: %s", actionResult.ActionType, actionResult.Error)
		}
	}

	return response, nil
}

// shouldExecuteAction determina se uma ação deve ser executada baseada no intent e confidence
func (c *Client) shouldExecuteAction(intent string, confidence float64) bool {
	// Lista de intents executáveis
	executableIntents := map[string]bool{
		"create_task":        true,
		"list_tasks":         true,
		"update_task":        true,
		"delete_task":        true,
		"complete_task":      true,
		"schedule_reminder":  true,
		"create_note":        true,
	}
	
	// Verifica se o intent é executável e se a confidence é alta o suficiente
	isExecutable := executableIntents[intent]
	highConfidence := confidence >= 0.7 // 70% de confiança mínima
	
	return isExecutable && highConfidence
}

// executeAction executa uma ação usando o ActionExecutor
func (c *Client) executeAction(intent string, entities map[string]interface{}, originalMessage, userID string) ActionResult {
	// Cria executor de ações
	executor := NewActionExecutor(apiClient, userID)
	
	// Executa a ação
	return executor.Execute(intent, entities, originalMessage)
}

// processAudioMessage processa uma mensagem de áudio
func (c *Client) processAudioMessage(audioMsg AudioMessage) {
	start := time.Now()
	
	log.Printf("Processando mensagem de áudio do usuário %s, formato: %s", 
		audioMsg.UserID, audioMsg.AudioFormat)

	// Processa áudio usando AudioHandler
	response, err := audioHandler.ProcessAudioMessage(audioMsg)
	if err != nil {
		log.Printf("Erro no processamento de áudio: %v", err)
		// Envia resposta de erro
		errorResponse := Response{
			ID:           generateID(),
			Content:      fmt.Sprintf("🎙️ Erro ao processar áudio: %v\n\nTente novamente ou digite sua mensagem.", err),
			Type:         "error",
			Intent:       "error",
			Confidence:   0.0,
			Timestamp:    time.Now(),
			CorrelationID: audioMsg.CorrelationID,
			Suggestions:  []string{"Tentar novamente", "Digitar mensagem", "Ver formatos suportados"},
		}
		messagesTotal.WithLabelValues(audioMsg.Type, "error").Inc()
		responseBytes, _ := json.Marshal(errorResponse)
		c.Send <- responseBytes
		return
	}
	
	// Verifica se deve executar ação baseada no intent processado
	if c.shouldExecuteAction(response.Intent, response.Confidence) {
		actionResult := c.executeAction(response.Intent, make(map[string]interface{}), response.Content, audioMsg.UserID)
		
		if actionResult.Success {
			// Substitui a resposta pelo resultado da ação executada
			response.Content = fmt.Sprintf("🎙️ Comando executado!\n\n%s", actionResult.Message)
			actionsExecuted.WithLabelValues(actionResult.ActionType, "success").Inc()
		} else {
			// Mantém resposta de transcrição e adiciona erro da ação
			response.Content = fmt.Sprintf("%s\n\n❌ Erro ao executar ação: %s", response.Content, actionResult.Error)
			actionsExecuted.WithLabelValues(actionResult.ActionType, "error").Inc()
		}
	}
	
	messagesTotal.WithLabelValues(audioMsg.Type, "processed").Inc()
	responseBytes, _ := json.Marshal(response)
	c.Send <- responseBytes

	// Métricas
	messageProcessingDuration.WithLabelValues(audioMsg.Type).Observe(time.Since(start).Seconds())
}

// fallbackNLUProcessing processamento de fallback quando NLU não está disponível
func (c *Client) fallbackNLUProcessing(ctx context.Context, msg Message) Response {
	log.Println("Usando processamento de fallback (NLU indisponível)")
	
	// Análise simples baseada em palavras-chave para fallback
	intent := "unknown"
	confidence := 0.3
	responseContent := "Estou com dificuldades técnicas, mas entendi sua mensagem! Como posso ajudar?"

	lowerContent := strings.ToLower(msg.Content)
	switch {
	case contains(lowerContent, []string{"olá", "oi", "hello", "hey", "bom dia", "boa tarde"}):
		intent = "greeting"
		confidence = 0.8
		responseContent = "Olá! Sou o CareAI. No momento estou com limitações técnicas, mas posso ajudar no básico."
		
	case contains(lowerContent, []string{"tchau", "bye", "obrigado", "valeu", "até", "fui"}):
		intent = "goodbye"
		confidence = 0.8
		responseContent = "Até logo! Obrigado por usar o CareAI!"
		
	case contains(lowerContent, []string{"tarefa", "task", "fazer", "criar", "adicionar"}):
		intent = "create_task"
		confidence = 0.6
		responseContent = "Entendi que você quer criar uma tarefa. No momento estou com limitações, tente novamente em instantes."
		
	case contains(lowerContent, []string{"ajuda", "help", "socorro", "não entendi"}):
		intent = "help"
		confidence = 0.7
		responseContent = "Estou aqui para ajudar! No momento tenho limitações técnicas, mas logo estarei 100% operacional."
	}

	return Response{
		ID:           generateID(),
		Content:      responseContent,
		Type:         "text",
		Intent:       intent,
		Confidence:   confidence,
		Timestamp:    time.Now(),
		CorrelationID: msg.CorrelationID,
		Suggestions:  []string{"Tentar novamente", "Aguardar um momento", "Falar com suporte"},
	}
}

// contains verifica se o texto contém alguma das palavras-chave
func contains(text string, keywords []string) bool {
	for _, keyword := range keywords {
		if len(text) >= len(keyword) {
			for i := 0; i <= len(text)-len(keyword); i++ {
				if text[i:i+len(keyword)] == keyword {
					return true
				}
			}
		}
	}
	return false
}

// generateID gera um ID único
func generateID() string {
	return fmt.Sprintf("%d", time.Now().UnixNano())
}

// handleWebSocket trata conexões WebSocket
func handleWebSocket(hub *Hub, c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("Erro ao fazer upgrade do WebSocket: %v", err)
		return
	}

	// TODO: Extrair user_id do token JWT
	userID := c.Query("user_id")
	if userID == "" {
		userID = "anonymous"
	}

	client := &Client{
		ID:     generateID(),
		UserID: userID,
		Conn:   conn,
		Send:   make(chan []byte, 256),
		Hub:    hub,
	}

	client.Hub.register <- client

	// Inicia goroutines para leitura e escrita
	go client.writePump()
	go client.readPump()
}

// healthCheck endpoint de health check
func healthCheck(c *gin.Context) {
	// Verifica conectividade com NLU Pipeline
	nluStatus := "unknown"
	if nluClient != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		
		// Tenta fazer health check do NLU
		resp, err := http.NewRequestWithContext(ctx, "GET", nluClient.baseURL+"/health", nil)
		if err == nil {
			httpResp, err := nluClient.httpClient.Do(resp)
			if err == nil {
				defer httpResp.Body.Close()
				if httpResp.StatusCode == http.StatusOK {
					nluStatus = "healthy"
				} else {
					nluStatus = "unhealthy"
				}
			} else {
				nluStatus = "unreachable"
			}
		} else {
			nluStatus = "error"
		}
	}

	status := "healthy"
	if nluStatus != "healthy" {
		status = "degraded" // Serviço funciona mas com limitações
	}

	c.JSON(http.StatusOK, gin.H{
		"status":     status,
		"service":    "chat-gateway",
		"version":    "1.0.0",
		"timestamp":  time.Now().UTC(),
		"components": gin.H{
			"websocket": "healthy",
			"nlu_pipeline": gin.H{
				"status": nluStatus,
				"url":    nluClient.baseURL,
			},
		},
		"features": []string{
			"real-time chat",
			"intent recognition",
			"websocket support",
			"prometheus metrics",
		},
	})
}

func main() {
	log.Println("🚀 Iniciando CareAI Chat Gateway...")

	// Inicializar cliente NLU
	nluURL := os.Getenv("NLU_SERVICE_URL")
	if nluURL == "" {
		nluURL = "http://localhost:8001" // URL padrão do NLU Pipeline
	}
	nluClient = NewNLUClient(nluURL)
	log.Printf("✅ Cliente NLU configurado: %s", nluURL)

	// Criar hub
	hub := NewHub()
	go hub.Run()

	// Configurar Gin
	if os.Getenv("ENVIRONMENT") == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.Default()

	// Middleware de CORS
	router.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		
		c.Next()
	})

	// Rotas
	router.GET("/health", healthCheck)
	router.GET("/metrics", gin.WrapH(promhttp.Handler()))
	router.GET("/ws", func(c *gin.Context) {
		handleWebSocket(hub, c)
	})

	// Documentação da API
	router.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"service":     "CareAI Chat Gateway",
			"version":     "1.0.0",
			"description": "WebSocket gateway para comunicação em tempo real com processamento NLU",
			"endpoints": gin.H{
				"GET /":        "Esta documentação",
				"GET /health":  "Health check do serviço e dependências",
				"GET /metrics": "Métricas Prometheus",
				"GET /ws":      "WebSocket endpoint (query param: user_id)",
				"POST /test":   "Endpoint de teste para validar integração NLU",
			},
			"websocket": gin.H{
				"url":     "/ws?user_id=YOUR_USER_ID",
				"example": "ws://localhost:4000/ws?user_id=test_user",
			},
			"features": []string{
				"Real-time WebSocket communication",
				"NLU Pipeline integration",
				"Intent recognition with confidence scores",
				"Prometheus metrics and observability",
				"Graceful error handling with fallback",
			},
		})
	})

	// Endpoint de teste para validar integração NLU
	router.POST("/test", func(c *gin.Context) {
		var req struct {
			Message string `json:"message" binding:"required"`
			UserID  string `json:"user_id"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if req.UserID == "" {
			req.UserID = "test_user"
		}

		// Simula processamento através do Chat Gateway
		msg := Message{
			ID:           generateID(),
			UserID:       req.UserID,
			Content:      req.Message,
			Type:         "text",
			Timestamp:    time.Now(),
			CorrelationID: generateID(),
		}

		// Cria cliente temporário para teste
		client := &Client{ID: "test_client", UserID: req.UserID}
		
		ctx := context.Background()
		response, err := client.processWithNLU(ctx, msg)
		
		if err != nil {
			// Fallback para erro
			c.JSON(http.StatusOK, gin.H{
				"status": "error",
				"error":  err.Error(),
				"fallback": client.fallbackNLUProcessing(ctx, msg),
			})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"status":   "success",
			"request":  msg,
			"response": response,
		})
	})

	// Configurar servidor
	port := os.Getenv("PORT")
	if port == "" {
		port = "4000"
	}

	srv := &http.Server{
		Addr:    ":" + port,
		Handler: router,
	}

	// Graceful shutdown
	go func() {
		log.Printf("✅ Servidor rodando na porta %s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Erro ao iniciar servidor: %v", err)
		}
	}()

	// Aguardar sinal de interrupção
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("🛑 Encerrando servidor...")

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Forçando encerramento do servidor:", err)
	}

	log.Println("✅ Servidor encerrado graciosamente")
} 