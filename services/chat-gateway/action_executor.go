package main

import (
	"fmt"
	"log"
	"strings"
	"time"
)

// ActionResult representa o resultado de uma ação executada
type ActionResult struct {
	Success           bool                   `json:"success"`
	Message           string                 `json:"message"`
	Data              interface{}            `json:"data,omitempty"`
	RequiresConfirmation bool                `json:"requires_confirmation,omitempty"`
	ConfirmationData  map[string]interface{} `json:"confirmation_data,omitempty"`
	NextAction        string                 `json:"next_action,omitempty"`
	ActionType        string                 `json:"action_type,omitempty"`
	Error             string                 `json:"error,omitempty"`
}

// PendingConfirmation representa uma confirmação pendente
type PendingConfirmation struct {
	UserID         string                 `json:"user_id"`
	Type           string                 `json:"type"`
	Data           map[string]interface{} `json:"data"`
	TemporalAnalysis *TemporalAnalysis     `json:"temporal_analysis,omitempty"`
	OriginalMessage string                `json:"original_message"`
	Timestamp      time.Time              `json:"timestamp"`
}

// ActionExecutor executa ações baseadas em intents e entities
type ActionExecutor struct {
	apiClient         *APIClient
	temporalParser    *TemporalIntelligenceParser
	userID            string
	pendingConfirmations map[string]*PendingConfirmation  // userID -> confirmation
}

// NewActionExecutor cria uma nova instância do ActionExecutor
func NewActionExecutor(apiClient *APIClient, userID string) *ActionExecutor {
	return &ActionExecutor{
		apiClient:            apiClient,
		temporalParser:       NewTemporalIntelligenceParser(time.Now()),
		userID:               userID,
		pendingConfirmations: make(map[string]*PendingConfirmation),
	}
}

// Execute executa uma ação baseada no intent e entities
func (ae *ActionExecutor) Execute(intent string, entities map[string]interface{}, originalMessage string) ActionResult {
	log.Printf("🚀 Executando ação: intent=%s, entities=%v, userID=%s", intent, entities, ae.userID)

	// Verifica se há confirmação pendente
	if pending, exists := ae.pendingConfirmations[ae.userID]; exists {
		return ae.handlePendingConfirmation(pending, originalMessage)
	}

	// Executa ação baseada no intent
	switch intent {
	case "create_task":
		return ae.executeCreateTaskWithIntelligence(entities, originalMessage)
	case "list_tasks":
		return ae.executeListTasks()
	case "update_task":
		return ae.executeUpdateTask(entities, originalMessage)
	case "delete_task":
		return ae.executeDeleteTask(entities, originalMessage)
	case "complete_task":
		return ae.executeCompleteTask(entities, originalMessage)
	case "schedule_reminder":
		return ae.executeScheduleReminder(entities, originalMessage)
	default:
		return ActionResult{
			Success: false,
			Message: fmt.Sprintf("❌ Intent '%s' não implementado ainda", intent),
		}
	}
}

// handlePendingConfirmation lida com confirmações pendentes
func (ae *ActionExecutor) handlePendingConfirmation(pending *PendingConfirmation, response string) ActionResult {
	switch pending.Type {
	case "weekend_confirmation":
		return ae.handleWeekendConfirmation(pending, response)
	default:
		// Remove confirmação desconhecida
		delete(ae.pendingConfirmations, ae.userID)
		return ActionResult{
			Success: false, 
			Message: "❌ Confirmação não reconhecida. Vamos começar novamente.",
		}
	}
}

// handleWeekendConfirmation lida com confirmação sobre fins de semana
func (ae *ActionExecutor) handleWeekendConfirmation(pending *PendingConfirmation, response string) ActionResult {
	analysis := pending.TemporalAnalysis
	if analysis == nil {
		delete(ae.pendingConfirmations, ae.userID)
		return ActionResult{
			Success: false,
			Message: "❌ Erro na análise temporal. Vamos tentar novamente.",
		}
	}

	// Processa a resposta sobre fins de semana
	ae.temporalParser.ProcessWeekendResponse(response, analysis)
	
	// Remove a confirmação pendente
	delete(ae.pendingConfirmations, ae.userID)
	
	// Agora cria as tarefas com a decisão do usuário
	return ae.createTasksFromAnalysis(pending.Data, analysis, pending.OriginalMessage)
}

// executeCreateTaskWithIntelligence executa criação de tarefa com inteligência temporal
func (ae *ActionExecutor) executeCreateTaskWithIntelligence(entities map[string]interface{}, originalMessage string) ActionResult {
	// Usa inteligência temporal para analisar a requisição
	analysis, err := ae.temporalParser.AnalyzeTemporalRequest(originalMessage, entities)
	if err != nil {
		log.Printf("❌ Erro na análise temporal: %v", err)
		return ae.executeCreateTask(entities, originalMessage) // Fallback para lógica antiga
	}

	// Se requer pergunta inteligente, criar confirmação pendente
	if analysis.RequiresQuestion {
		confirmationData := map[string]interface{}{
			"title":       getStringFromEntities(entities, "task_title", "Tarefa"),
			"description": getStringFromEntities(entities, "description", ""),
			"priority":    getStringFromEntities(entities, "priority", "medium"),
			"category":    getStringFromEntities(entities, "category", "geral"),
		}
		
		// Salva confirmação pendente
		ae.pendingConfirmations[ae.userID] = &PendingConfirmation{
			UserID:           ae.userID,
			Type:            "weekend_confirmation",
			Data:            confirmationData,
			TemporalAnalysis: analysis,
			OriginalMessage: originalMessage,
			Timestamp:       time.Now(),
		}
		
		return ActionResult{
			Success:             true,
			Message:             ae.temporalParser.FormatIntelligentResponse(analysis),
			RequiresConfirmation: true,
			ConfirmationData: map[string]interface{}{
				"type":     "weekend_confirmation",
				"question": analysis.IntelligentQuestion,
			},
			NextAction: "awaiting_weekend_confirmation",
		}
	}

	// Se não requer pergunta, cria as tarefas diretamente
	taskData := map[string]interface{}{
		"title":       getStringFromEntities(entities, "task_title", "Tarefa"),
		"description": getStringFromEntities(entities, "description", ""),
		"priority":    getStringFromEntities(entities, "priority", "medium"),
		"category":    getStringFromEntities(entities, "category", "geral"),
	}
	
	return ae.createTasksFromAnalysis(taskData, analysis, originalMessage)
}

// createTasksFromAnalysis cria tarefas baseado na análise temporal
func (ae *ActionExecutor) createTasksFromAnalysis(taskData map[string]interface{}, analysis *TemporalAnalysis, originalMessage string) ActionResult {
	title := taskData["title"].(string)
	description := taskData["description"].(string)
	priority := taskData["priority"].(string)
	category := taskData["category"].(string)

	var results []string
	var tasksCreated []interface{}
	
	// Gera tarefas baseado nos dias inteligentes
	for i, dayName := range analysis.SuggestedDays {
		// Calcula a data específica para cada dia
		targetDate := ae.calculateDateForDay(dayName, analysis.StartDate)
		
		// Nome da tarefa com numeração e data
		taskTitle := fmt.Sprintf("%s (%d/%d)", title, i+1, len(analysis.SuggestedDays))
		
		// Descrição com horário e detalhes inteligentes
		taskDescription := description
		if analysis.TaskTime != "" {
			taskDescription = fmt.Sprintf("%s - Agendado para %s", description, analysis.TaskTime)
		}
		
		// Data/hora formatada para o display
		displayDate := ae.formatDateForDisplay(targetDate, analysis.TaskTime)
		
		// Cria a tarefa via API
		taskRequest := TaskCreateRequest{
			Title:       taskTitle,
			Description: taskDescription,
			Priority:    priority,
			Category:    category,
			DueDate:     targetDate.Format("2006-01-02"),
		}
		
		task, err := ae.apiClient.CreateTask(ae.userID, taskRequest)
		if err != nil {
			log.Printf("❌ Erro ao criar tarefa %d: %v", i+1, err)
			results = append(results, fmt.Sprintf("❌ Erro ao criar tarefa para %s", displayDate))
			continue
		}
		
		results = append(results, fmt.Sprintf("✅ %s - %s", taskTitle, displayDate))
		tasksCreated = append(tasksCreated, task)
	}
	
	// Resposta inteligente baseada no resultado
	weekendText := ""
	if analysis.WeekendStrategy.IncludeWeekends {
		weekendText = " (incluindo fins de semana)"
	}
	
	successMessage := fmt.Sprintf("🚀 **Rotina criada com sucesso!**\n\n%s\n\n**%d tarefa(s) adicionada(s) ao seu calendário%s!** 💪\n\n%s", 
		strings.Join(results, "\n"), 
		len(tasksCreated),
		weekendText,
		analysis.Reasoning)
	
	return ActionResult{
		Success: true,
		Message: successMessage,
		Data: map[string]interface{}{
			"tasks_created": tasksCreated,
			"total_tasks":   len(tasksCreated),
			"analysis":      analysis,
		},
	}
}

// calculateDateForDay calcula a data específica para um dia da semana
func (ae *ActionExecutor) calculateDateForDay(dayName string, startDate time.Time) time.Time {
	dayMap := map[string]time.Weekday{
		"monday":    time.Monday,
		"tuesday":   time.Tuesday,
		"wednesday": time.Wednesday,
		"thursday":  time.Thursday,
		"friday":    time.Friday,
		"saturday":  time.Saturday,
		"sunday":    time.Sunday,
	}
	
	targetWeekday, exists := dayMap[dayName]
	if !exists {
		return startDate // Fallback
	}
	
	// Encontra a próxima ocorrência deste dia da semana
	current := startDate
	for current.Weekday() != targetWeekday {
		current = current.AddDate(0, 0, 1)
	}
	
	return current
}

// formatDateForDisplay formata uma data para exibição amigável
func (ae *ActionExecutor) formatDateForDisplay(date time.Time, timeStr string) string {
	weekdayNames := map[time.Weekday]string{
		time.Monday:    "Segunda-feira",
		time.Tuesday:   "Terça-feira",
		time.Wednesday: "Quarta-feira",
		time.Thursday:  "Quinta-feira",
		time.Friday:    "Sexta-feira",
		time.Saturday:  "Sábado",
		time.Sunday:    "Domingo",
	}
	
	weekdayName := weekdayNames[date.Weekday()]
	
	if timeStr != "" {
		return fmt.Sprintf("%s, %02d/%02d às %s", weekdayName, date.Day(), date.Month(), timeStr)
	}
	
	return fmt.Sprintf("%s, %02d/%02d", weekdayName, date.Day(), date.Month())
}

// executeCreateTask - mantém lógica antiga como fallback
func (ae *ActionExecutor) executeCreateTask(entities map[string]interface{}, originalMessage string) ActionResult {
	// Implementação da lógica antiga como fallback
	title := getStringFromEntities(entities, "task_title", "Nova Tarefa")
	description := getStringFromEntities(entities, "description", "")
	priority := getStringFromEntities(entities, "priority", "medium")
	category := getStringFromEntities(entities, "category", "geral")
	
	// Usa o SmartDateParser antigo
	dateParser := NewSmartDateParser()
	pattern := dateParser.ParseRecurrence(originalMessage, entities)
	
	if pattern.IsRecurring {
		return ae.createRecurringTasks(title, description, priority, category, pattern, originalMessage)
	}
	
	return ae.createSingleTask(title, description, priority, category, pattern)
}

// createRecurringTasks cria múltiplas tarefas baseadas no padrão de recorrência
func (ae *ActionExecutor) createRecurringTasks(title, description, priority, category string, pattern RecurrencePattern, originalMessage string) ActionResult {
	dateParser := NewSmartDateParser()
	schedules := dateParser.GenerateTaskSchedules(pattern)
	
	if len(schedules) == 0 {
		return ActionResult{
			Success: false,
			Message: "❌ Não foi possível gerar cronograma para as tarefas.",
		}
	}

	var results []string
	var tasksCreated []interface{}

	for i, schedule := range schedules {
		taskTitle := fmt.Sprintf("%s (%d/%d)", title, i+1, len(schedules))
		taskDescription := description
		if schedule.Time != "" {
			taskDescription = fmt.Sprintf("%s - Agendado para %s", description, schedule.Time)
		}

		taskRequest := TaskCreateRequest{
			Title:       taskTitle,
			Description: taskDescription,
			Priority:    priority,
			Category:    category,
			DueDate:     schedule.Date.Format("2006-01-02"),
		}

		task, err := ae.apiClient.CreateTask(ae.userID, taskRequest)
		if err != nil {
			log.Printf("❌ Erro ao criar tarefa %d: %v", i+1, err)
			results = append(results, fmt.Sprintf("❌ Erro ao criar tarefa para %s", schedule.DisplayName))
			continue
		}

		results = append(results, fmt.Sprintf("✅ %s - %s", taskTitle, schedule.DisplayName))
		tasksCreated = append(tasksCreated, task)
	}

	successMessage := fmt.Sprintf("🚀 **Tarefas recorrentes criadas!**\n\n%s\n\n**%d tarefa(s) adicionada(s)!** 📅", 
		strings.Join(results, "\n"), len(tasksCreated))

	return ActionResult{
		Success: true,
		Message: successMessage,
		Data: map[string]interface{}{
			"tasks_created": tasksCreated,
			"total_tasks":   len(tasksCreated),
		},
	}
}

// createSingleTask cria uma única tarefa
func (ae *ActionExecutor) createSingleTask(title, description, priority, category string, pattern RecurrencePattern) ActionResult {
	taskRequest := TaskCreateRequest{
		Title:       title,
		Description: description,
		Priority:    priority,
		Category:    category,
		DueDate:     pattern.StartDate.Format("2006-01-02"),
	}

	task, err := ae.apiClient.CreateTask(ae.userID, taskRequest)
	if err != nil {
		log.Printf("❌ Erro ao criar tarefa: %v", err)
		return ActionResult{
			Success: false,
			Message: "❌ Erro ao criar tarefa. Tente novamente.",
		}
	}

	displayDate := pattern.StartDate.Format("02/01/2006")
	timeText := ""
	if pattern.Time != "" {
		timeText = fmt.Sprintf(" às %s", pattern.Time)
	}

	return ActionResult{
		Success: true,
		Message: fmt.Sprintf("✅ **Tarefa criada!**\n\n📝 %s\n🗓️ %s%s", title, displayDate, timeText),
		Data:    task,
	}
}

// executeListTasks lista as tarefas do usuário
func (ae *ActionExecutor) executeListTasks() ActionResult {
	tasks, err := ae.apiClient.ListTasks(ae.userID)
	if err != nil {
		log.Printf("❌ Erro ao listar tarefas: %v", err)
		return ActionResult{
			Success: false,
			Message: "❌ Erro ao buscar suas tarefas. Tente novamente.",
		}
	}

	if len(tasks) == 0 {
		return ActionResult{
			Success: true,
			Message: "📋 Você não tem tarefas no momento. Que tal criar uma nova?",
			Data:    []interface{}{},
		}
	}

	// Formatar lista de tarefas
	var taskList []string
	for i, task := range tasks {
		status := "⏳"
		if task.Completed {
			status = "✅"
		}
		
		taskList = append(taskList, fmt.Sprintf("%d. %s %s", i+1, status, task.Title))
	}

	message := fmt.Sprintf("📋 **Suas Tarefas (%d):**\n\n%s", len(tasks), strings.Join(taskList, "\n"))

	return ActionResult{
		Success: true,
		Message: message,
		Data:    tasks,
	}
}

// executeScheduleReminder agenda um lembrete/evento
func (ae *ActionExecutor) executeScheduleReminder(entities map[string]interface{}, originalMessage string) ActionResult {
	title := getStringFromEntities(entities, "title", "Lembrete")
	description := getStringFromEntities(entities, "description", "")
	dateStr := getStringFromEntities(entities, "date", "")
	timeStr := getStringFromEntities(entities, "time", "")

	// Para lembretes, usar a API de eventos
	eventRequest := EventCreateRequest{
		Title:       title,
		Description: description,
		Date:        dateStr,
		Time:        timeStr,
		Type:        "reminder",
	}

	err := ae.apiClient.CreateEvent(ae.userID, eventRequest)
	if err != nil {
		log.Printf("❌ Erro ao criar lembrete: %v", err)
		return ActionResult{
			Success: false,
			Message: "❌ Erro ao agendar lembrete. Tente novamente.",
		}
	}

	return ActionResult{
		Success: true,
		Message: fmt.Sprintf("⏰ **Lembrete agendado!**\n\n📝 %s\n🗓️ %s %s", title, dateStr, timeStr),
	}
}

// executeCreateNote cria uma nova nota
func (ae *ActionExecutor) executeCreateNote(entities map[string]interface{}, originalMessage string) ActionResult {
	// Por enquanto, converte nota em tarefa
	// TODO: Implementar endpoint de notas quando estiver pronto
	return ActionResult{
		Success: true,
		Message: "📝 Funcionalidade de notas em desenvolvimento. Por enquanto, que tal criar uma tarefa?",
	}
}

// executeUpdateTask, executeDeleteTask, executeCompleteTask - implementações básicas
func (ae *ActionExecutor) executeUpdateTask(entities map[string]interface{}, originalMessage string) ActionResult {
	return ActionResult{
		Success: false,
		Message: "🔧 Funcionalidade de atualizar tarefas em desenvolvimento.",
	}
}

func (ae *ActionExecutor) executeDeleteTask(entities map[string]interface{}, originalMessage string) ActionResult {
	return ActionResult{
		Success: false,
		Message: "🔧 Funcionalidade de deletar tarefas em desenvolvimento.",
	}
}

func (ae *ActionExecutor) executeCompleteTask(entities map[string]interface{}, originalMessage string) ActionResult {
	return ActionResult{
		Success: false,
		Message: "🔧 Funcionalidade de completar tarefas em desenvolvimento.",
	}
}

// Funções auxiliares
func (ae *ActionExecutor) extractString(entities map[string]interface{}, key, defaultValue string) string {
	if value, ok := entities[key]; ok {
		if strValue, ok := value.(string); ok {
			return strValue
		}
	}
	return defaultValue
}

func (ae *ActionExecutor) inferCategory(title, message string) string {
	title = strings.ToLower(title)
	message = strings.ToLower(message)
	
	// Categorias baseadas em palavras-chave
	if containsAny(title+" "+message, []string{"treino", "academia", "exercício", "corrida", "caminhada", "saúde"}) {
		return "Saúde"
	}
	if containsAny(title+" "+message, []string{"reunião", "meeting", "trabalho", "projeto", "cliente", "empresa"}) {
		return "Trabalho"
	}
	if containsAny(title+" "+message, []string{"comprar", "mercado", "shopping", "loja", "pagar", "conta"}) {
		return "Pessoal"
	}
	if containsAny(title+" "+message, []string{"estudo", "estudar", "curso", "livro", "prova", "aprender"}) {
		return "Estudo"
	}
	if containsAny(title+" "+message, []string{"família", "filho", "filha", "esposa", "marido", "pai", "mãe"}) {
		return "Família"
	}
	
	return "Geral"
}

func (ae *ActionExecutor) formatDateTime(date time.Time, timeStr string) string {
	if timeStr == "" {
		return date.Format("2006-01-02")
	}
	
	// Combina data e hora
	dateStr := date.Format("2006-01-02")
	
	// Normaliza o formato da hora
	if len(timeStr) == 5 && strings.Contains(timeStr, ":") {
		return fmt.Sprintf("%sT%s:00", dateStr, timeStr)
	}
	
	return dateStr
}

func (ae *ActionExecutor) formatDate(date time.Time) string {
	return date.Format("2006-01-02")
}

func (ae *ActionExecutor) getPatternDescription(pattern RecurrencePattern, originalMessage string) string {
	switch pattern.Type {
	case "weekdays":
		if containsAny(originalMessage, []string{"rotina"}) {
			return "Rotina"
		}
		return "Agendamento semanal"
	case "daily":
		return "Rotina diária"
	case "weekends":
		return "Agendamento de fim de semana"
	default:
		return "Agendamento"
	}
}

// getStringFromEntities extrai string das entities com fallback
func getStringFromEntities(entities map[string]interface{}, key, defaultValue string) string {
	if val, exists := entities[key]; exists {
		if str, ok := val.(string); ok && str != "" {
			return str
		}
	}
	return defaultValue
} 