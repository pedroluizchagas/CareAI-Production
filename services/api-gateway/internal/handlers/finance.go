package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog/log"
)

type FinanceHandler struct {
	db *sql.DB
}

func NewFinanceHandler(db *sql.DB) *FinanceHandler {
	return &FinanceHandler{db: db}
}

// Transaction representa uma transação financeira
type Transaction struct {
	ID            string    `json:"id"`
	UserID        string    `json:"user_id"`
	Type          string    `json:"type"`          // income, expense
	Amount        float64   `json:"amount"`
	Description   string    `json:"description"`
	Category      string    `json:"category"`
	Date          string    `json:"date"`          // YYYY-MM-DD
	Recurring     bool      `json:"recurring"`
	RecurringType *string   `json:"recurring_type"` // daily, weekly, monthly
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// Budget representa um orçamento por categoria
type Budget struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	Category    string    `json:"category"`
	LimitAmount float64   `json:"limit_amount"`
	Spent       float64   `json:"spent"`
	Remaining   float64   `json:"remaining"` // calculated field
	Period      string    `json:"period"`    // weekly, monthly
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CreateTransactionRequest representa a estrutura para criar uma transação
type CreateTransactionRequest struct {
	Type          string  `json:"type" binding:"required,oneof=income expense"`
	Amount        float64 `json:"amount" binding:"required,gt=0"`
	Description   string  `json:"description" binding:"required,max=255"`
	Category      string  `json:"category" binding:"required,max=50"`
	Date          string  `json:"date" binding:"required"`
	Recurring     bool    `json:"recurring,omitempty"`
	RecurringType *string `json:"recurring_type,omitempty" binding:"omitempty,oneof=daily weekly monthly"`
}

// UpdateTransactionRequest representa a estrutura para atualizar uma transação
type UpdateTransactionRequest struct {
	Type          *string  `json:"type,omitempty" binding:"omitempty,oneof=income expense"`
	Amount        *float64 `json:"amount,omitempty" binding:"omitempty,gt=0"`
	Description   *string  `json:"description,omitempty" binding:"omitempty,max=255"`
	Category      *string  `json:"category,omitempty" binding:"omitempty,max=50"`
	Date          *string  `json:"date,omitempty"`
	Recurring     *bool    `json:"recurring,omitempty"`
	RecurringType *string  `json:"recurring_type,omitempty" binding:"omitempty,oneof=daily weekly monthly"`
}

// CreateBudgetRequest representa a estrutura para criar um orçamento
type CreateBudgetRequest struct {
	Category    string  `json:"category" binding:"required,max=50"`
	LimitAmount float64 `json:"limit_amount" binding:"required,gt=0"`
	Period      string  `json:"period" binding:"omitempty,oneof=weekly monthly"`
}

// UpdateBudgetRequest representa a estrutura para atualizar um orçamento
type UpdateBudgetRequest struct {
	LimitAmount *float64 `json:"limit_amount,omitempty" binding:"omitempty,gt=0"`
	Period      *string  `json:"period,omitempty" binding:"omitempty,oneof=weekly monthly"`
}

// ===============================
// TRANSACTION HANDLERS
// ===============================

// CreateTransaction cria uma nova transação
func (h *FinanceHandler) CreateTransaction(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateTransactionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind transaction creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Validar data
	if _, err := time.Parse("2006-01-02", req.Date); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de data inválido. Use YYYY-MM-DD"})
		return
	}

	// Validar recorrência
	if req.Recurring && req.RecurringType == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tipo de recorrência é obrigatório quando recurring=true"})
		return
	}

	transaction := &Transaction{
		ID:            uuid.New().String(),
		UserID:        userID.(string),
		Type:          req.Type,
		Amount:        req.Amount,
		Description:   req.Description,
		Category:      req.Category,
		Date:          req.Date,
		Recurring:     req.Recurring,
		RecurringType: req.RecurringType,
	}

	query := `
		INSERT INTO transactions (id, user_id, type, amount, description, category, date, recurring, recurring_type)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING created_at, updated_at`

	var recurringTypeValue interface{}
	if transaction.RecurringType != nil {
		recurringTypeValue = *transaction.RecurringType
	}

	err := h.db.QueryRow(query,
		transaction.ID, transaction.UserID, transaction.Type, transaction.Amount,
		transaction.Description, transaction.Category, transaction.Date,
		transaction.Recurring, recurringTypeValue).Scan(&transaction.CreatedAt, &transaction.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar transação"})
		return
	}

	// Atualizar budget se for expense
	if transaction.Type == "expense" {
		h.updateBudgetSpent(transaction.UserID, transaction.Category, transaction.Amount)
	}

	log.Info().
		Str("transaction_id", transaction.ID).
		Str("user_id", transaction.UserID).
		Str("type", transaction.Type).
		Float64("amount", transaction.Amount).
		Msg("Transaction created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": transaction})
}

// GetTransactions recupera todas as transações do usuário
func (h *FinanceHandler) GetTransactions(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Parâmetros de consulta opcionais
	transactionType := c.Query("type")
	category := c.Query("category")
	dateFrom := c.Query("date_from")
	dateTo := c.Query("date_to")

	query := `
		SELECT id, user_id, type, amount, description, category, date, recurring, recurring_type, created_at, updated_at
		FROM transactions 
		WHERE user_id = $1`
	
	var args []interface{}
	args = append(args, userID)
	argIndex := 2

	if transactionType != "" {
		query += " AND type = $" + strconv.Itoa(argIndex)
		args = append(args, transactionType)
		argIndex++
	}

	if category != "" {
		query += " AND category = $" + strconv.Itoa(argIndex)
		args = append(args, category)
		argIndex++
	}

	if dateFrom != "" {
		query += " AND date >= $" + strconv.Itoa(argIndex)
		args = append(args, dateFrom)
		argIndex++
	}

	if dateTo != "" {
		query += " AND date <= $" + strconv.Itoa(argIndex)
		args = append(args, dateTo)
		argIndex++
	}

	query += " ORDER BY date DESC, created_at DESC"

	rows, err := h.db.Query(query, args...)
	if err != nil {
		log.Error().Err(err).Msg("Failed to query transactions")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar transações"})
		return
	}
	defer rows.Close()

	var transactions []Transaction
	for rows.Next() {
		var transaction Transaction
		var recurringType sql.NullString

		err := rows.Scan(
			&transaction.ID, &transaction.UserID, &transaction.Type,
			&transaction.Amount, &transaction.Description, &transaction.Category,
			&transaction.Date, &transaction.Recurring, &recurringType,
			&transaction.CreatedAt, &transaction.UpdatedAt)

		if err != nil {
			log.Error().Err(err).Msg("Failed to scan transaction")
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar transações"})
			return
		}

		if recurringType.Valid {
			transaction.RecurringType = &recurringType.String
		}

		transactions = append(transactions, transaction)
	}

	c.JSON(http.StatusOK, gin.H{"data": transactions})
}

// GetTransaction recupera uma transação específica
func (h *FinanceHandler) GetTransaction(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	transactionID := c.Param("id")
	if transactionID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da transação é obrigatório"})
		return
	}

	query := `
		SELECT id, user_id, type, amount, description, category, date, recurring, recurring_type, created_at, updated_at
		FROM transactions 
		WHERE id = $1 AND user_id = $2`

	var transaction Transaction
	var recurringType sql.NullString

	err := h.db.QueryRow(query, transactionID, userID).Scan(
		&transaction.ID, &transaction.UserID, &transaction.Type,
		&transaction.Amount, &transaction.Description, &transaction.Category,
		&transaction.Date, &transaction.Recurring, &recurringType,
		&transaction.CreatedAt, &transaction.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Transação não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to get transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar transação"})
		return
	}

	if recurringType.Valid {
		transaction.RecurringType = &recurringType.String
	}

	c.JSON(http.StatusOK, gin.H{"data": transaction})
}

// UpdateTransaction atualiza uma transação existente
func (h *FinanceHandler) UpdateTransaction(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	transactionID := c.Param("id")
	if transactionID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da transação é obrigatório"})
		return
	}

	var req UpdateTransactionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind transaction update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Validar data
	if req.Date != nil {
		if _, err := time.Parse("2006-01-02", *req.Date); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Formato de data inválido. Use YYYY-MM-DD"})
			return
		}
	}

	if req.Recurring != nil && *req.Recurring && req.RecurringType == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Tipo de recorrência é obrigatório quando recurring=true"})
		return
	}

	// Obter dados atuais da transação para atualizar budget
	var currentTransaction Transaction
	var currentRecurringType sql.NullString
	currentQuery := `SELECT type, amount, category FROM transactions WHERE id = $1 AND user_id = $2`
	err := h.db.QueryRow(currentQuery, transactionID, userID).Scan(
		&currentTransaction.Type, &currentTransaction.Amount, &currentTransaction.Category)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Transação não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to get current transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar transação atual"})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{}
	args := []interface{}{}
	argIndex := 1

	if req.Type != nil {
		setParts = append(setParts, "type = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Type)
		argIndex++
	}
	if req.Amount != nil {
		setParts = append(setParts, "amount = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Amount)
		argIndex++
	}
	if req.Description != nil {
		setParts = append(setParts, "description = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Description)
		argIndex++
	}
	if req.Category != nil {
		setParts = append(setParts, "category = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Category)
		argIndex++
	}
	if req.Date != nil {
		setParts = append(setParts, "date = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Date)
		argIndex++
	}
	if req.Recurring != nil {
		setParts = append(setParts, "recurring = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Recurring)
		argIndex++
	}
	if req.RecurringType != nil {
		setParts = append(setParts, "recurring_type = $"+strconv.Itoa(argIndex))
		args = append(args, req.RecurringType)
		argIndex++
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	// Adicionar updated_at
	setParts = append(setParts, "updated_at = NOW()")

	// Adicionar WHERE clause
	args = append(args, transactionID, userID)
	whereClause := " WHERE id = $" + strconv.Itoa(argIndex) + " AND user_id = $" + strconv.Itoa(argIndex+1)

	query := "UPDATE transactions SET " + string(setParts[0])
	for i := 1; i < len(setParts); i++ {
		query += ", " + setParts[i]
	}
	query += whereClause + " RETURNING id, user_id, type, amount, description, category, date, recurring, recurring_type, created_at, updated_at"

	var transaction Transaction
	err = h.db.QueryRow(query, args...).Scan(
		&transaction.ID, &transaction.UserID, &transaction.Type,
		&transaction.Amount, &transaction.Description, &transaction.Category,
		&transaction.Date, &transaction.Recurring, &currentRecurringType,
		&transaction.CreatedAt, &transaction.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to update transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar transação"})
		return
	}

	if currentRecurringType.Valid {
		transaction.RecurringType = &currentRecurringType.String
	}

	// Atualizar budget se necessário
	if currentTransaction.Type == "expense" {
		// Remover valor antigo
		h.updateBudgetSpent(transaction.UserID, currentTransaction.Category, -currentTransaction.Amount)
		// Adicionar novo valor se ainda for expense
		if transaction.Type == "expense" {
			h.updateBudgetSpent(transaction.UserID, transaction.Category, transaction.Amount)
		}
	} else if transaction.Type == "expense" {
		// Era income, agora é expense
		h.updateBudgetSpent(transaction.UserID, transaction.Category, transaction.Amount)
	}

	log.Info().
		Str("transaction_id", transaction.ID).
		Str("user_id", transaction.UserID).
		Msg("Transaction updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": transaction})
}

// DeleteTransaction exclui uma transação
func (h *FinanceHandler) DeleteTransaction(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	transactionID := c.Param("id")
	if transactionID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID da transação é obrigatório"})
		return
	}

	// Obter dados da transação para atualizar budget
	var transaction Transaction
	getQuery := `SELECT type, amount, category FROM transactions WHERE id = $1 AND user_id = $2`
	err := h.db.QueryRow(getQuery, transactionID, userID).Scan(
		&transaction.Type, &transaction.Amount, &transaction.Category)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Transação não encontrada"})
			return
		}
		log.Error().Err(err).Msg("Failed to get transaction for deletion")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar transação"})
		return
	}

	// Excluir transação
	query := "DELETE FROM transactions WHERE id = $1 AND user_id = $2"
	result, err := h.db.Exec(query, transactionID, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to delete transaction")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao excluir transação"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Error().Err(err).Msg("Failed to get rows affected")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}

	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transação não encontrada"})
		return
	}

	// Atualizar budget se era expense
	if transaction.Type == "expense" {
		h.updateBudgetSpent(userID.(string), transaction.Category, -transaction.Amount)
	}

	log.Info().
		Str("transaction_id", transactionID).
		Str("user_id", userID.(string)).
		Msg("Transaction deleted successfully")

	c.JSON(http.StatusOK, gin.H{"message": "Transação excluída com sucesso"})
}

// ===============================
// BUDGET HANDLERS
// ===============================

// CreateBudget cria um novo orçamento
func (h *FinanceHandler) CreateBudget(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	var req CreateBudgetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind budget creation request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Definir valor padrão para period
	if req.Period == "" {
		req.Period = "monthly"
	}

	budget := &Budget{
		ID:          uuid.New().String(),
		UserID:      userID.(string),
		Category:    req.Category,
		LimitAmount: req.LimitAmount,
		Period:      req.Period,
		Spent:       0,
	}

	query := `
		INSERT INTO budgets (id, user_id, category, limit_amount, period, spent)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING created_at, updated_at`

	err := h.db.QueryRow(query,
		budget.ID, budget.UserID, budget.Category,
		budget.LimitAmount, budget.Period, budget.Spent).Scan(&budget.CreatedAt, &budget.UpdatedAt)

	if err != nil {
		log.Error().Err(err).Msg("Failed to create budget")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao criar orçamento"})
		return
	}

	// Calcular valor restante
	budget.Remaining = budget.LimitAmount - budget.Spent

	log.Info().
		Str("budget_id", budget.ID).
		Str("user_id", budget.UserID).
		Str("category", budget.Category).
		Float64("limit_amount", budget.LimitAmount).
		Msg("Budget created successfully")

	c.JSON(http.StatusCreated, gin.H{"data": budget})
}

// GetBudgets recupera todos os orçamentos do usuário
func (h *FinanceHandler) GetBudgets(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	// Parâmetros de consulta opcionais
	category := c.Query("category")
	period := c.Query("period")

	query := `
		SELECT id, user_id, category, limit_amount, spent, period, created_at, updated_at
		FROM budgets 
		WHERE user_id = $1`
	
	var args []interface{}
	args = append(args, userID)
	argIndex := 2

	if category != "" {
		query += " AND category = $" + strconv.Itoa(argIndex)
		args = append(args, category)
		argIndex++
	}

	if period != "" {
		query += " AND period = $" + strconv.Itoa(argIndex)
		args = append(args, period)
	}

	query += " ORDER BY category ASC"

	rows, err := h.db.Query(query, args...)
	if err != nil {
		log.Error().Err(err).Msg("Failed to query budgets")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao buscar orçamentos"})
		return
	}
	defer rows.Close()

	var budgets []Budget
	for rows.Next() {
		var budget Budget

		err := rows.Scan(
			&budget.ID, &budget.UserID, &budget.Category,
			&budget.LimitAmount, &budget.Spent, &budget.Period,
			&budget.CreatedAt, &budget.UpdatedAt)

		if err != nil {
			log.Error().Err(err).Msg("Failed to scan budget")
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao processar orçamentos"})
			return
		}

		// Calcular valor restante
		budget.Remaining = budget.LimitAmount - budget.Spent

		budgets = append(budgets, budget)
	}

	c.JSON(http.StatusOK, gin.H{"data": budgets})
}

// UpdateBudget atualiza um orçamento existente
func (h *FinanceHandler) UpdateBudget(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	budgetID := c.Param("id")
	if budgetID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do orçamento é obrigatório"})
		return
	}

	var req UpdateBudgetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Error().Err(err).Msg("Failed to bind budget update request")
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dados inválidos", "details": err.Error()})
		return
	}

	// Construir query de atualização dinamicamente
	setParts := []string{}
	args := []interface{}{}
	argIndex := 1

	if req.LimitAmount != nil {
		setParts = append(setParts, "limit_amount = $"+strconv.Itoa(argIndex))
		args = append(args, *req.LimitAmount)
		argIndex++
	}
	if req.Period != nil {
		setParts = append(setParts, "period = $"+strconv.Itoa(argIndex))
		args = append(args, *req.Period)
		argIndex++
	}

	if len(setParts) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nenhum campo para atualizar"})
		return
	}

	// Adicionar updated_at
	setParts = append(setParts, "updated_at = NOW()")

	// Adicionar WHERE clause
	args = append(args, budgetID, userID)
	whereClause := " WHERE id = $" + strconv.Itoa(argIndex) + " AND user_id = $" + strconv.Itoa(argIndex+1)

	query := "UPDATE budgets SET " + string(setParts[0])
	for i := 1; i < len(setParts); i++ {
		query += ", " + setParts[i]
	}
	query += whereClause + " RETURNING id, user_id, category, limit_amount, spent, period, created_at, updated_at"

	var budget Budget
	err := h.db.QueryRow(query, args...).Scan(
		&budget.ID, &budget.UserID, &budget.Category,
		&budget.LimitAmount, &budget.Spent, &budget.Period,
		&budget.CreatedAt, &budget.UpdatedAt)

	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "Orçamento não encontrado"})
			return
		}
		log.Error().Err(err).Msg("Failed to update budget")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao atualizar orçamento"})
		return
	}

	// Calcular valor restante
	budget.Remaining = budget.LimitAmount - budget.Spent

	log.Info().
		Str("budget_id", budget.ID).
		Str("user_id", budget.UserID).
		Msg("Budget updated successfully")

	c.JSON(http.StatusOK, gin.H{"data": budget})
}

// DeleteBudget exclui um orçamento
func (h *FinanceHandler) DeleteBudget(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		log.Error().Msg("user_id not found in context")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Usuário não autorizado"})
		return
	}

	budgetID := c.Param("id")
	if budgetID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID do orçamento é obrigatório"})
		return
	}

	query := "DELETE FROM budgets WHERE id = $1 AND user_id = $2"
	result, err := h.db.Exec(query, budgetID, userID)
	if err != nil {
		log.Error().Err(err).Msg("Failed to delete budget")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro ao excluir orçamento"})
		return
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Error().Err(err).Msg("Failed to get rows affected")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Erro interno"})
		return
	}

	if rowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Orçamento não encontrado"})
		return
	}

	log.Info().
		Str("budget_id", budgetID).
		Str("user_id", userID.(string)).
		Msg("Budget deleted successfully")

	c.JSON(http.StatusOK, gin.H{"message": "Orçamento excluído com sucesso"})
}

// ===============================
// HELPER FUNCTIONS
// ===============================

// updateBudgetSpent atualiza o valor gasto de um orçamento
func (h *FinanceHandler) updateBudgetSpent(userID, category string, amount float64) {
	query := `
		UPDATE budgets 
		SET spent = spent + $1, updated_at = NOW()
		WHERE user_id = $2 AND category = $3`
	
	_, err := h.db.Exec(query, amount, userID, category)
	if err != nil {
		log.Error().Err(err).
			Str("user_id", userID).
			Str("category", category).
			Float64("amount", amount).
			Msg("Failed to update budget spent")
	}
} 