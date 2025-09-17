package main

import (
	"fmt"
	"strconv"
	"strings"
	"time"
)

// TemporalContext contém informações sobre o contexto temporal atual
type TemporalContext struct {
	CurrentTime    time.Time
	CurrentHour    int
	CurrentWeekday time.Weekday
	TaskTime       string
	TaskHour       int
}

// WeekendPreference representa as preferências do usuário sobre fins de semana
type WeekendPreference struct {
	IncludeWeekends   bool
	IncludeSaturday   bool
	IncludeSunday     bool
	NeedsConfirmation bool
	Question          string
}

// TemporalIntelligenceParser é um parser temporal inteligente
type TemporalIntelligenceParser struct {
	baseTime   time.Time
	context    TemporalContext
}

// NewTemporalIntelligenceParser cria uma nova instância do parser temporal inteligente
func NewTemporalIntelligenceParser(baseTime time.Time) *TemporalIntelligenceParser {
	return &TemporalIntelligenceParser{
		baseTime: baseTime,
		context: TemporalContext{
			CurrentTime:    baseTime,
			CurrentHour:    baseTime.Hour(),
			CurrentWeekday: baseTime.Weekday(),
		},
	}
}

// AnalyzeTemporalRequest analisa uma solicitação temporal e determina a melhor estratégia
func (tip *TemporalIntelligenceParser) AnalyzeTemporalRequest(message string, entities map[string]interface{}) (*TemporalAnalysis, error) {
	analysis := &TemporalAnalysis{
		RequestType:       tip.determineRequestType(message),
		CurrentContext:    tip.context,
		TaskTime:          tip.extractAndParseTime(entities),
		WeekendStrategy:   tip.determineWeekendStrategy(message),
		SuggestedDays:     []string{},
		RequiresQuestion:  false,
		IntelligentQuestion: "",
	}

	// Analisa inteligência temporal
	tip.analyzeTimeIntelligence(analysis, message)
	
	// Determina se precisa fazer pergunta sobre fins de semana
	tip.analyzeWeekendIntelligence(analysis, message)
	
	// Gera os dias sugeridos baseado na análise
	analysis.SuggestedDays = tip.generateIntelligentDays(analysis)
	
	return analysis, nil
}

// TemporalAnalysis contém a análise completa de uma requisição temporal
type TemporalAnalysis struct {
	RequestType         string
	CurrentContext      TemporalContext
	TaskTime            string
	TaskHour            int
	WeekendStrategy     WeekendPreference
	SuggestedDays       []string
	RequiresQuestion    bool
	IntelligentQuestion string
	StartDate           time.Time
	Reasoning           string
}

// determineRequestType identifica o tipo de requisição temporal
func (tip *TemporalIntelligenceParser) determineRequestType(message string) string {
	message = strings.ToLower(message)
	
	if containsAny(message, []string{"rotina", "routine", "toda semana", "every week"}) {
		return "routine"
	}
	
	if containsAny(message, []string{"essa semana", "esta semana", "this week"}) {
		return "this_week"
	}
	
	if containsAny(message, []string{"todo dia", "diariamente", "daily", "todos os dias"}) {
		return "daily"
	}
	
	if containsAny(message, []string{"segunda a sexta", "dias úteis", "weekdays"}) {
		return "weekdays_only"
	}
	
	return "single_task"
}

// extractAndParseTime extrai e analisa o horário da tarefa
func (tip *TemporalIntelligenceParser) extractAndParseTime(entities map[string]interface{}) string {
	// Busca por time nas entities
	if timeVal, exists := entities["time"]; exists {
		if timeStr, ok := timeVal.(string); ok {
			return timeStr
		}
	}
	
	// Busca por date que pode conter horário
	if dateVal, exists := entities["date"]; exists {
		if dateStr, ok := dateVal.(string); ok {
			return tip.extractTimeFromString(dateStr)
		}
	}
	
	return ""
}

// extractTimeFromString extrai horário de uma string
func (tip *TemporalIntelligenceParser) extractTimeFromString(str string) string {
	str = strings.ToLower(str)
	
	// Padrões de horário mais sofisticados
	timePatterns := []string{
		"às", "as", "at", ":", "horas", "hrs", "h",
	}
	
	for _, pattern := range timePatterns {
		if strings.Contains(str, pattern) {
			parts := strings.Split(str, pattern)
			if len(parts) > 1 {
				timeStr := strings.TrimSpace(parts[1])
				// Remove palavras extras e pega só o número
				words := strings.Fields(timeStr)
				if len(words) > 0 {
					return tip.normalizeTimeString(words[0])
				}
			}
		}
	}
	
	return ""
}

// normalizeTimeString normaliza uma string de tempo
func (tip *TemporalIntelligenceParser) normalizeTimeString(timeStr string) string {
	// Remove caracteres não numéricos exceto ':'
	cleaned := strings.Map(func(r rune) rune {
		if (r >= '0' && r <= '9') || r == ':' {
			return r
		}
		return -1
	}, timeStr)
	
	// Se tem só números, assume formato HH
	if strings.Contains(cleaned, ":") {
		return cleaned
	}
	
	// Se são só números, converte para formato HH:00
	if len(cleaned) <= 2 {
		if hour, err := strconv.Atoi(cleaned); err == nil && hour >= 0 && hour <= 23 {
			return fmt.Sprintf("%02d:00", hour)
		}
	}
	
	return cleaned
}

// parseTaskHour converte string de tempo para hora numérica
func (tip *TemporalIntelligenceParser) parseTaskHour(timeStr string) int {
	if timeStr == "" {
		return -1
	}
	
	// Se tem formato HH:MM
	if strings.Contains(timeStr, ":") {
		parts := strings.Split(timeStr, ":")
		if len(parts) >= 1 {
			if hour, err := strconv.Atoi(parts[0]); err == nil {
				return hour
			}
		}
	}
	
	// Se é só um número
	if hour, err := strconv.Atoi(timeStr); err == nil {
		return hour
	}
	
	return -1
}

// analyzeTimeIntelligence analisa a inteligência temporal da requisição
func (tip *TemporalIntelligenceParser) analyzeTimeIntelligence(analysis *TemporalAnalysis, message string) {
	analysis.TaskHour = tip.parseTaskHour(analysis.TaskTime)
	
	// Determina se deveria começar hoje ou amanhã
	if analysis.TaskHour != -1 {
		currentHour := tip.context.CurrentHour
		
		if analysis.TaskHour <= currentHour {
			// Horário já passou hoje
			analysis.StartDate = tip.baseTime.AddDate(0, 0, 1) // Amanhã
			analysis.Reasoning = fmt.Sprintf("Como são %d:00 e o treino é às %s, começarei a partir de amanhã", 
				currentHour, analysis.TaskTime)
		} else {
			// Ainda dá tempo hoje
			analysis.StartDate = tip.baseTime // Hoje
			analysis.Reasoning = fmt.Sprintf("Como são %d:00 e o treino é às %s, ainda dá tempo de incluir hoje", 
				currentHour, analysis.TaskTime)
		}
	} else {
		// Sem horário específico, assume próximo dia útil
		analysis.StartDate = tip.getNextBusinessDay()
		analysis.Reasoning = "Sem horário específico, começarei no próximo dia útil"
	}
}

// analyzeWeekendIntelligence determina se precisa perguntar sobre fins de semana
func (tip *TemporalIntelligenceParser) analyzeWeekendIntelligence(analysis *TemporalAnalysis, message string) {
	message = strings.ToLower(message)
	
	// Se já especificou apenas dias úteis
	if containsAny(message, []string{"segunda a sexta", "dias úteis", "weekdays"}) {
		analysis.WeekendStrategy = WeekendPreference{
			IncludeWeekends:   false,
			NeedsConfirmation: false,
		}
		return
	}
	
	// Se já especificou incluir fins de semana
	if containsAny(message, []string{"todo dia", "todos os dias", "sábado", "domingo", "fim de semana"}) {
		analysis.WeekendStrategy = WeekendPreference{
			IncludeWeekends:   true,
			IncludeSaturday:   true,
			IncludeSunday:     true,
			NeedsConfirmation: false,
		}
		return
	}
	
	// Para rotinas genéricas, fazer pergunta inteligente baseada no contexto
	if analysis.RequestType == "routine" || analysis.RequestType == "this_week" {
		currentDay := tip.context.CurrentWeekday
		
		// Pergunta contextual baseada no dia atual
		var question string
		switch currentDay {
		case time.Sunday:
			question = "Devo incluir treino hoje (domingo) e no sábado também? Ou prefere apenas dias úteis?"
		case time.Saturday:
			question = "Devo incluir treino amanhã (domingo) também? Ou prefere apenas dias úteis?"
		case time.Friday:
			question = "Devo incluir treino no final de semana (sábado e domingo) também?"
		default:
			question = "Devo incluir treino nos fins de semana (sábado e domingo) também?"
		}
		
		analysis.WeekendStrategy = WeekendPreference{
			NeedsConfirmation: true,
			Question:         question,
		}
		analysis.RequiresQuestion = true
		analysis.IntelligentQuestion = question
	}
}

// determineWeekendStrategy determina a estratégia para fins de semana
func (tip *TemporalIntelligenceParser) determineWeekendStrategy(message string) WeekendPreference {
	message = strings.ToLower(message)
	
	// Estratégia explícita
	if containsAny(message, []string{"segunda a sexta", "dias úteis"}) {
		return WeekendPreference{IncludeWeekends: false}
	}
	
	if containsAny(message, []string{"todo dia", "todos os dias"}) {
		return WeekendPreference{
			IncludeWeekends: true,
			IncludeSaturday: true,
			IncludeSunday:   true,
		}
	}
	
	// Padrão: perguntar
	return WeekendPreference{NeedsConfirmation: true}
}

// generateIntelligentDays gera os dias baseado na análise inteligente
func (tip *TemporalIntelligenceParser) generateIntelligentDays(analysis *TemporalAnalysis) []string {
	if analysis.RequiresQuestion {
		// Se precisa perguntar, retorna dias úteis como padrão temporário
		return tip.generateBusinessDaysFromDate(analysis.StartDate)
	}
	
	if analysis.WeekendStrategy.IncludeWeekends {
		return tip.generateAllDaysFromDate(analysis.StartDate)
	}
	
	return tip.generateBusinessDaysFromDate(analysis.StartDate)
}

// generateBusinessDaysFromDate gera dias úteis a partir de uma data
func (tip *TemporalIntelligenceParser) generateBusinessDaysFromDate(startDate time.Time) []string {
	var days []string
	
	current := startDate
	for i := 0; i < 7; i++ {
		weekday := current.Weekday()
		if weekday >= time.Monday && weekday <= time.Friday {
			dayName := strings.ToLower(weekday.String())
			days = append(days, dayName)
		}
		current = current.AddDate(0, 0, 1)
	}
	
	return days
}

// generateAllDaysFromDate gera todos os dias a partir de uma data
func (tip *TemporalIntelligenceParser) generateAllDaysFromDate(startDate time.Time) []string {
	var days []string
	
	current := startDate
	for i := 0; i < 7; i++ {
		dayName := strings.ToLower(current.Weekday().String())
		days = append(days, dayName)
		current = current.AddDate(0, 0, 1)
	}
	
	return days
}

// getNextBusinessDay retorna o próximo dia útil
func (tip *TemporalIntelligenceParser) getNextBusinessDay() time.Time {
	current := tip.baseTime
	
	for {
		weekday := current.Weekday()
		if weekday >= time.Monday && weekday <= time.Friday {
			return current
		}
		current = current.AddDate(0, 0, 1)
	}
}

// FormatIntelligentResponse formata uma resposta inteligente baseada na análise
func (tip *TemporalIntelligenceParser) FormatIntelligentResponse(analysis *TemporalAnalysis) string {
	if analysis.RequiresQuestion {
		return fmt.Sprintf("Entendi que você quer criar uma rotina de treino às %s! %s\n\n%s", 
			analysis.TaskTime, analysis.Reasoning, analysis.IntelligentQuestion)
	}
	
	dayCount := len(analysis.SuggestedDays)
	weekendText := ""
	if analysis.WeekendStrategy.IncludeWeekends {
		weekendText = " (incluindo fins de semana)"
	}
	
	return fmt.Sprintf("Perfeito! Vou criar sua rotina de treino às %s para %d dias%s. %s", 
		analysis.TaskTime, dayCount, weekendText, analysis.Reasoning)
}

// ProcessWeekendResponse processa a resposta do usuário sobre fins de semana
func (tip *TemporalIntelligenceParser) ProcessWeekendResponse(response string, analysis *TemporalAnalysis) {
	response = strings.ToLower(response)
	
	if containsAny(response, []string{"sim", "yes", "inclui", "pode", "quero"}) {
		analysis.WeekendStrategy.IncludeWeekends = true
		analysis.WeekendStrategy.IncludeSaturday = true
		analysis.WeekendStrategy.IncludeSunday = true
		analysis.SuggestedDays = tip.generateAllDaysFromDate(analysis.StartDate)
	} else if containsAny(response, []string{"não", "no", "nao", "apenas dias úteis", "só dias úteis"}) {
		analysis.WeekendStrategy.IncludeWeekends = false
		analysis.SuggestedDays = tip.generateBusinessDaysFromDate(analysis.StartDate)
	} else if containsAny(response, []string{"só sábado", "apenas sábado"}) {
		analysis.WeekendStrategy.IncludeSaturday = true
		analysis.WeekendStrategy.IncludeSunday = false
		analysis.SuggestedDays = append(tip.generateBusinessDaysFromDate(analysis.StartDate), "saturday")
	}
	
	analysis.RequiresQuestion = false
} 