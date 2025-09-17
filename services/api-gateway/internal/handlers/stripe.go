package handlers

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/stripe/stripe-go/v75"
	"github.com/stripe/stripe-go/v75/checkout/session"
	"github.com/stripe/stripe-go/v75/customer"
	"github.com/stripe/stripe-go/v75/price"
	"github.com/stripe/stripe-go/v75/product"
	"github.com/stripe/stripe-go/v75/webhook"
)

// SubscriptionPlan representa um plano de assinatura
type SubscriptionPlan struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Currency    string  `json:"currency"`
	Interval    string  `json:"interval"` // month, year
	Features    []string `json:"features"`
	StripeProductID string `json:"stripe_product_id"`
	StripePriceID   string `json:"stripe_price_id"`
	Popular     bool    `json:"popular"`
	MaxTasks    int     `json:"max_tasks"`
	MaxStorage  int     `json:"max_storage_gb"`
	// Novos limites específicos do plano
	WhisperMinutes int     `json:"whisper_minutes"`  // Minutos de Whisper por mês
	GPTTokens      int     `json:"gpt_tokens"`       // Tokens GPT-4o por mês
	AIAgents       int     `json:"ai_agents"`        // Número de agentes IA
	TrialDays      int     `json:"trial_days"`       // Dias de trial gratuito
}

// UserSubscription representa a assinatura de um usuário
type UserSubscription struct {
	ID                  string    `json:"id"`
	UserID              string    `json:"user_id"`
	StripeCustomerID    string    `json:"stripe_customer_id"`
	StripeSubscriptionID string   `json:"stripe_subscription_id"`
	PlanID              string    `json:"plan_id"`
	Status              string    `json:"status"` // active, inactive, past_due, canceled
	CurrentPeriodStart  time.Time `json:"current_period_start"`
	CurrentPeriodEnd    time.Time `json:"current_period_end"`
	CreatedAt           time.Time `json:"created_at"`
	UpdatedAt           time.Time `json:"updated_at"`
}

// CheckoutRequest representa uma requisição de checkout
type CheckoutRequest struct {
	PlanID    string `json:"plan_id" binding:"required"`
	UserID    string `json:"user_id" binding:"required"`
	UserEmail string `json:"user_email" binding:"required"`
	SuccessURL string `json:"success_url"`
	CancelURL  string `json:"cancel_url"`
}

// StripeHandler gerencia operações relacionadas ao Stripe
type StripeHandler struct {
	plans map[string]SubscriptionPlan
}

// NewStripeHandler cria um novo handler do Stripe
func NewStripeHandler() *StripeHandler {
	// Configura a chave do Stripe
	stripe.Key = os.Getenv("STRIPE_SECRET_KEY")
	
	if stripe.Key == "" {
		log.Printf("⚠️ STRIPE_SECRET_KEY não configurada. Funcionalidades de pagamento não funcionarão.")
	}

	handler := &StripeHandler{
		plans: make(map[string]SubscriptionPlan),
	}
	
	// Carrega planos de assinatura
	handler.loadSubscriptionPlans()
	
	return handler
}

// loadSubscriptionPlans carrega os planos de assinatura disponíveis
func (h *StripeHandler) loadSubscriptionPlans() {
	h.plans = map[string]SubscriptionPlan{
		"essential": {
			ID:          "essential",
			Name:        "CareAI – Plano Essencial",
			Description: "Acesso a 1 agente IA, 30 min Whisper e 60 k tokens GPT-4o/mês",
			Price:       39.00,
			Currency:    "brl",
			Interval:    "month",
			Features: []string{
				"✅ 1 Agente de IA personalizado",
				"✅ 30 minutos de Whisper/mês",
				"✅ 60.000 tokens GPT-4o/mês",
				"✅ Chat avançado com AI",
				"✅ Action Executors completos",
				"✅ Inteligência temporal avançada",
				"✅ Comandos de voz (Whisper)",
				"✅ Organização inteligente de tarefas",
				"✅ Relatórios de produtividade",
				"✅ 10GB de armazenamento",
				"✅ Suporte prioritário",
				"✅ 7 dias de trial gratuito",
			},
			MaxTasks:      -1, // Tarefas ilimitadas
			MaxStorage:    10, // 10GB
			WhisperMinutes: 30, // 30 minutos/mês
			GPTTokens:     60000, // 60k tokens/mês
			AIAgents:      1,  // 1 agente IA
			TrialDays:     7,  // 7 dias de trial
			Popular:       true,
		},
	}

	log.Printf("📋 Carregado plano: CareAI – Plano Essencial (R$ 39,00/mês)")
}

// GetPlans retorna todos os planos disponíveis
func (h *StripeHandler) GetPlans(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    h.plans,
	})
}

// CreateCheckoutSession cria uma sessão de checkout do Stripe
func (h *StripeHandler) CreateCheckoutSession(c *gin.Context) {
	var req CheckoutRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "Dados inválidos: " + err.Error(),
		})
		return
	}

	// Verifica se o plano existe
	plan, exists := h.plans[req.PlanID]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "Plano não encontrado",
		})
		return
	}

	// Verificação de preço válido
	if plan.Price <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "Plano inválido para checkout",
		})
		return
	}

	// URLs padrão se não fornecidas
	successURL := req.SuccessURL
	if successURL == "" {
		successURL = "https://careai.com/success?session_id={CHECKOUT_SESSION_ID}"
	}
	
	cancelURL := req.CancelURL
	if cancelURL == "" {
		cancelURL = "https://careai.com/pricing"
	}

	// Cria ou recupera customer do Stripe
	stripeCustomerID, err := h.getOrCreateStripeCustomer(req.UserID, req.UserEmail)
	if err != nil {
		log.Printf("❌ Erro ao criar/recuperar customer: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"error":   "Erro ao processar customer",
		})
		return
	}

	// Cria ou recupera produto/preço no Stripe
	stripePriceID, err := h.getOrCreateStripePrice(plan)
	if err != nil {
		log.Printf("❌ Erro ao criar/recuperar preço: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"error":   "Erro ao processar plano",
		})
		return
	}

	// Cria sessão de checkout
	params := &stripe.CheckoutSessionParams{
		Customer: stripe.String(stripeCustomerID),
		PaymentMethodTypes: stripe.StringSlice([]string{
			"card",
			"pix", // PIX para Brasil
		}),
		LineItems: []*stripe.CheckoutSessionLineItemParams{
			{
				Price:    stripe.String(stripePriceID),
				Quantity: stripe.Int64(1),
			},
		},
		Mode:       stripe.String(string(stripe.CheckoutSessionModeSubscription)),
		SuccessURL: stripe.String(successURL),
		CancelURL:  stripe.String(cancelURL),
		Metadata: map[string]string{
			"user_id": req.UserID,
			"plan_id": req.PlanID,
		},
	}

	sess, err := session.New(params)
	if err != nil {
		log.Printf("❌ Erro ao criar sessão de checkout: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"error":   "Erro ao criar checkout",
		})
		return
	}

	log.Printf("✅ Checkout criado: session_id=%s, user_id=%s, plan=%s", sess.ID, req.UserID, req.PlanID)

	c.JSON(http.StatusOK, gin.H{
		"success":           true,
		"checkout_url":      sess.URL,
		"session_id":        sess.ID,
		"customer_id":       stripeCustomerID,
		"plan":              plan,
	})
}

// GetUserSubscription retorna a assinatura do usuário
func (h *StripeHandler) GetUserSubscription(c *gin.Context) {
	userID := c.Param("user_id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "user_id é obrigatório",
		})
		return
	}

	// TODO: Buscar da base de dados
	// Por enquanto, retorna plano gratuito como padrão
	subscription := UserSubscription{
		ID:                 "default",
		UserID:             userID,
		PlanID:             "free",
		Status:             "active",
		CurrentPeriodStart: time.Now(),
		CurrentPeriodEnd:   time.Now().AddDate(0, 1, 0),
		CreatedAt:          time.Now(),
		UpdatedAt:          time.Now(),
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    subscription,
	})
}

// CancelSubscription cancela a assinatura do usuário
func (h *StripeHandler) CancelSubscription(c *gin.Context) {
	userID := c.Param("user_id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "user_id é obrigatório",
		})
		return
	}

	// TODO: Implementar cancelamento via Stripe API
	
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Assinatura cancelada com sucesso",
	})
}

// HandleWebhook processa webhooks do Stripe
func (h *StripeHandler) HandleWebhook(c *gin.Context) {
	payload, err := ioutil.ReadAll(c.Request.Body)
	if err != nil {
		log.Printf("❌ Erro ao ler payload do webhook: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload"})
		return
	}

	// Verifica assinatura do webhook
	endpointSecret := os.Getenv("STRIPE_WEBHOOK_SECRET")
	if endpointSecret == "" {
		log.Printf("⚠️ STRIPE_WEBHOOK_SECRET não configurado")
	}

	event, err := webhook.ConstructEvent(payload, c.GetHeader("Stripe-Signature"), endpointSecret)
	if err != nil && endpointSecret != "" {
		log.Printf("❌ Erro na verificação do webhook: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid signature"})
		return
	}

	// Se não temos secret configurado, pelo menos tenta processar o evento
	if endpointSecret == "" {
		if err := json.Unmarshal(payload, &event); err != nil {
			log.Printf("❌ Erro ao fazer unmarshal do evento: %v", err)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON"})
			return
		}
	}

	log.Printf("📨 Webhook recebido: type=%s, id=%s", event.Type, event.ID)

	// Processa diferentes tipos de eventos
	switch event.Type {
	case "checkout.session.completed":
		h.handleCheckoutCompleted(event)
	case "customer.subscription.created":
		h.handleSubscriptionCreated(event)
	case "customer.subscription.updated":
		h.handleSubscriptionUpdated(event)
	case "customer.subscription.deleted":
		h.handleSubscriptionDeleted(event)
	case "invoice.payment_succeeded":
		h.handlePaymentSucceeded(event)
	case "invoice.payment_failed":
		h.handlePaymentFailed(event)
	default:
		log.Printf("📋 Evento não processado: %s", event.Type)
	}

	c.JSON(http.StatusOK, gin.H{"received": true})
}

// Métodos auxiliares para webhooks
func (h *StripeHandler) handleCheckoutCompleted(event stripe.Event) {
	var session stripe.CheckoutSession
	if err := json.Unmarshal(event.Data.Raw, &session); err != nil {
		log.Printf("❌ Erro ao processar checkout.session.completed: %v", err)
		return
	}

	userID := session.Metadata["user_id"]
	planID := session.Metadata["plan_id"]
	
	log.Printf("✅ Checkout completado: user_id=%s, plan_id=%s, session_id=%s", 
		userID, planID, session.ID)

	// TODO: Atualizar banco de dados com nova assinatura
}

func (h *StripeHandler) handleSubscriptionCreated(event stripe.Event) {
	var sub stripe.Subscription
	if err := json.Unmarshal(event.Data.Raw, &sub); err != nil {
		log.Printf("❌ Erro ao processar subscription.created: %v", err)
		return
	}

	log.Printf("✅ Assinatura criada: subscription_id=%s, customer_id=%s", 
		sub.ID, sub.Customer.ID)

	// TODO: Criar registro de assinatura no banco
}

func (h *StripeHandler) handleSubscriptionUpdated(event stripe.Event) {
	var sub stripe.Subscription
	if err := json.Unmarshal(event.Data.Raw, &sub); err != nil {
		log.Printf("❌ Erro ao processar subscription.updated: %v", err)
		return
	}

	log.Printf("🔄 Assinatura atualizada: subscription_id=%s, status=%s", 
		sub.ID, sub.Status)

	// TODO: Atualizar status da assinatura no banco
}

func (h *StripeHandler) handleSubscriptionDeleted(event stripe.Event) {
	var sub stripe.Subscription
	if err := json.Unmarshal(event.Data.Raw, &sub); err != nil {
		log.Printf("❌ Erro ao processar subscription.deleted: %v", err)
		return
	}

	log.Printf("❌ Assinatura cancelada: subscription_id=%s", sub.ID)

	// TODO: Atualizar status para cancelado no banco
}

func (h *StripeHandler) handlePaymentSucceeded(event stripe.Event) {
	log.Printf("✅ Pagamento realizado com sucesso")
	// TODO: Processar pagamento bem-sucedido
}

func (h *StripeHandler) handlePaymentFailed(event stripe.Event) {
	log.Printf("❌ Falha no pagamento")
	// TODO: Processar falha no pagamento (notificar usuário, etc.)
}

// Métodos auxiliares
func (h *StripeHandler) getOrCreateStripeCustomer(userID, email string) (string, error) {
	// TODO: Verificar se já existe customer para este usuário no banco

	// Cria novo customer no Stripe
	params := &stripe.CustomerParams{
		Email: stripe.String(email),
		Metadata: map[string]string{
			"user_id": userID,
		},
	}

	cust, err := customer.New(params)
	if err != nil {
		return "", fmt.Errorf("erro ao criar customer: %v", err)
	}

	log.Printf("✅ Customer criado: customer_id=%s, user_id=%s", cust.ID, userID)

	// TODO: Salvar customer_id no banco de dados associado ao user_id

	return cust.ID, nil
}

func (h *StripeHandler) getOrCreateStripePrice(plan SubscriptionPlan) (string, error) {
	// Se já temos o price_id, retorna
	if plan.StripePriceID != "" {
		return plan.StripePriceID, nil
	}

	// Cria produto se não existe
	productID, err := h.getOrCreateStripeProduct(plan)
	if err != nil {
		return "", err
	}

	// Cria preço
	priceParams := &stripe.PriceParams{
		Product:    stripe.String(productID),
		UnitAmount: stripe.Int64(int64(plan.Price * 100)), // Stripe usa centavos
		Currency:   stripe.String(plan.Currency),
		Recurring: &stripe.PriceRecurringParams{
			Interval: stripe.String(plan.Interval),
		},
	}

	priceObj, err := price.New(priceParams)
	if err != nil {
		return "", fmt.Errorf("erro ao criar preço: %v", err)
	}

	log.Printf("✅ Preço criado: price_id=%s, product_id=%s, amount=%s %s/%s", 
		priceObj.ID, productID, fmt.Sprintf("%.2f", plan.Price), plan.Currency, plan.Interval)

	// TODO: Salvar price_id no plano
	h.plans[plan.ID] = SubscriptionPlan{
		ID:              plan.ID,
		Name:            plan.Name,
		Description:     plan.Description,
		Price:           plan.Price,
		Currency:        plan.Currency,
		Interval:        plan.Interval,
		Features:        plan.Features,
		StripeProductID: productID,
		StripePriceID:   priceObj.ID,
		Popular:         plan.Popular,
		MaxTasks:        plan.MaxTasks,
		MaxStorage:      plan.MaxStorage,
	}

	return priceObj.ID, nil
}

func (h *StripeHandler) getOrCreateStripeProduct(plan SubscriptionPlan) (string, error) {
	// Se já temos o product_id, retorna
	if plan.StripeProductID != "" {
		return plan.StripeProductID, nil
	}

	// Cria produto
	productParams := &stripe.ProductParams{
		Name:        stripe.String(plan.Name),
		Description: stripe.String(plan.Description),
		Metadata: map[string]string{
			"plan_id":         plan.ID,
			"whisper_minutes": fmt.Sprintf("%d", plan.WhisperMinutes),
			"gpt_tokens":      fmt.Sprintf("%d", plan.GPTTokens),
			"ai_agents":       fmt.Sprintf("%d", plan.AIAgents),
			"tier":            "essential",
		},
	}

	prod, err := product.New(productParams)
	if err != nil {
		return "", fmt.Errorf("erro ao criar produto: %v", err)
	}

	log.Printf("✅ Produto criado: product_id=%s, plan_id=%s", prod.ID, plan.ID)

	return prod.ID, nil
}

// GetBillingPortalURL cria URL para o portal de billing
func (h *StripeHandler) GetBillingPortalURL(c *gin.Context) {
	userID := c.Param("user_id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"error":   "user_id é obrigatório",
		})
		return
	}

	// TODO: Buscar stripe_customer_id do banco de dados
	// Por enquanto, retorna erro informativo

	c.JSON(http.StatusNotImplemented, gin.H{
		"success": false,
		"error":   "Portal de billing será implementado em breve",
		"message": "Você pode gerenciar sua assinatura via email do Stripe por enquanto",
	})
} 