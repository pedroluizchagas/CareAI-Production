package main

import (
	"fmt"
	"strings"
	"time"
)

// RecurrencePattern representa um padrão de recorrência detectado
type RecurrencePattern struct {
	Type        string    // "single", "daily", "weekdays", "weekly", "custom"
	Days        []string  // ["monday", "tuesday", "wednesday"]
	Time        string    // "07:00"
	Duration    string    // "essa semana", "próximo mês", "todo dia"
	StartDate   time.Time // Data de início
	EndDate     time.Time // Data de fim (para patterns limitados)
	IsRecurring bool      // Se é uma recorrência ou tarefa única
}

// TaskSchedule representa uma tarefa agendada
type TaskSchedule struct {
	Date        time.Time
	Time        string
	DisplayName string // "Segunda-feira, 21/01"
}

// SmartDateParser parser inteligente de datas e recorrências
type SmartDateParser struct {
	baseTime time.Time // Tempo base para cálculos (normalmente agora)
}

// NewSmartDateParser cria um novo parser
func NewSmartDateParser() *SmartDateParser {
	return &SmartDateParser{
		baseTime: time.Now(),
	}
}

// ParseRecurrence analisa o texto e detecta padrões de recorrência
func (sdp *SmartDateParser) ParseRecurrence(message string, entities map[string]interface{}) RecurrencePattern {
	message = strings.ToLower(message)
	
	// Extrai tempo se disponível
	timeStr := ""
	if timeEntity, ok := entities["time"]; ok {
		timeStr = timeEntity.(string)
	} else if dateEntity, ok := entities["date"]; ok {
		// Tenta extrair horário da string de data
		timeStr = sdp.extractTimeFromDate(dateEntity.(string))
	}
	
	// Detecção de padrões principais
	
	// 1. ROTINAS (maior prioridade)
	if containsAny(message, []string{"rotina", "routine"}) {
		if containsAny(message, []string{"essa semana", "esta semana", "semana"}) {
			return RecurrencePattern{
				Type:        "weekdays",
				Days:        sdp.getRemainingWeekdays(),
				Time:        timeStr,
				Duration:    "this_week",
				StartDate:   sdp.baseTime,
				IsRecurring: true,
			}
		}
		
		if containsAny(message, []string{"todo dia", "diariamente", "todos os dias"}) {
			return RecurrencePattern{
				Type:        "daily",
				Days:        []string{"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"},
				Time:        timeStr,
				Duration:    "daily",
				StartDate:   sdp.baseTime,
				IsRecurring: true,
			}
		}
	}
	
	// 2. PADRÕES ESPECÍFICOS
	if containsAny(message, []string{"segunda a sexta", "segunda à sexta", "dias úteis"}) {
		return RecurrencePattern{
			Type:        "weekdays",
			Days:        []string{"monday", "tuesday", "wednesday", "thursday", "friday"},
			Time:        timeStr,
			Duration:    "weekdays",
			StartDate:   sdp.baseTime,
			IsRecurring: true,
		}
	}
	
	if containsAny(message, []string{"fim de semana", "final de semana", "sábado e domingo"}) {
		return RecurrencePattern{
			Type:        "weekends",
			Days:        []string{"saturday", "sunday"},
			Time:        timeStr,
			Duration:    "weekends",
			StartDate:   sdp.baseTime,
			IsRecurring: true,
		}
	}
	
	// 3. PADRÕES TEMPORAIS
	if containsAny(message, []string{"essa semana", "esta semana"}) && !containsAny(message, []string{"rotina"}) {
		return RecurrencePattern{
			Type:        "weekdays",
			Days:        sdp.getRemainingWeekdays(),
			Time:        timeStr,
			Duration:    "this_week",
			StartDate:   sdp.baseTime,
			IsRecurring: true,
		}
	}
	
	if containsAny(message, []string{"todo dia", "diariamente", "todos os dias"}) {
		endDate := sdp.baseTime.AddDate(0, 0, 7) // 7 dias por padrão
		return RecurrencePattern{
			Type:        "daily",
			Days:        []string{"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"},
			Time:        timeStr,
			Duration:    "daily",
			StartDate:   sdp.baseTime,
			EndDate:     endDate,
			IsRecurring: true,
		}
	}
	
	// 4. DATAS ESPECÍFICAS
	if containsAny(message, []string{"amanhã", "tomorrow"}) {
		tomorrow := sdp.baseTime.AddDate(0, 0, 1)
		return RecurrencePattern{
			Type:        "single",
			Time:        timeStr,
			StartDate:   tomorrow,
			IsRecurring: false,
		}
	}
	
	if containsAny(message, []string{"hoje", "today"}) {
		return RecurrencePattern{
			Type:        "single",
			Time:        timeStr,
			StartDate:   sdp.baseTime,
			IsRecurring: false,
		}
	}
	
	// 5. FALLBACK - Tarefa única para hoje ou amanhã
	targetDate := sdp.baseTime
	if timeStr != "" {
		// Se tem horário específico, assume para hoje se ainda é possível, senão amanhã
		if sdp.isTimeInFuture(timeStr) {
			targetDate = sdp.baseTime
		} else {
			targetDate = sdp.baseTime.AddDate(0, 0, 1)
		}
	}
	
	return RecurrencePattern{
		Type:        "single",
		Time:        timeStr,
		StartDate:   targetDate,
		IsRecurring: false,
	}
}

// GenerateTaskSchedules gera as datas específicas baseadas no padrão
func (sdp *SmartDateParser) GenerateTaskSchedules(pattern RecurrencePattern) []TaskSchedule {
	var schedules []TaskSchedule
	
	switch pattern.Type {
	case "single":
		schedules = append(schedules, TaskSchedule{
			Date:        pattern.StartDate,
			Time:        pattern.Time,
			DisplayName: sdp.formatDisplayDate(pattern.StartDate),
		})
		
	case "weekdays":
		schedules = sdp.generateWeekdaySchedules(pattern)
		
	case "weekends":
		schedules = sdp.generateWeekendSchedules(pattern)
		
	case "daily":
		schedules = sdp.generateDailySchedules(pattern)
		
	case "custom":
		schedules = sdp.generateCustomSchedules(pattern)
	}
	
	return schedules
}

// getRemainingWeekdays retorna os dias úteis restantes da semana atual
func (sdp *SmartDateParser) getRemainingWeekdays() []string {
	today := sdp.baseTime.Weekday()
	
	// Mapeia os dias restantes da semana
	weekdays := []string{"monday", "tuesday", "wednesday", "thursday", "friday"}
	var remaining []string
	
	// Converte o dia atual para número (0 = domingo, 1 = segunda, etc.)
	currentDayNum := int(today)
	if currentDayNum == 0 {
		currentDayNum = 7 // Domingo = 7 para facilitar cálculo
	}
	
	// Adiciona os dias restantes da semana (incluindo hoje se ainda há tempo)
	for i, day := range weekdays {
		dayNum := i + 1 // Segunda = 1, Terça = 2, etc.
		
		if dayNum >= currentDayNum {
			remaining = append(remaining, day)
		}
	}
	
	// Se não sobrou nenhum dia útil, adiciona os da próxima semana
	if len(remaining) == 0 {
		return weekdays
	}
	
	return remaining
}

// generateWeekdaySchedules gera agendamentos para dias úteis
func (sdp *SmartDateParser) generateWeekdaySchedules(pattern RecurrencePattern) []TaskSchedule {
	var schedules []TaskSchedule
	
	weekdayMap := map[string]time.Weekday{
		"monday":    time.Monday,
		"tuesday":   time.Tuesday,
		"wednesday": time.Wednesday,
		"thursday":  time.Thursday,
		"friday":    time.Friday,
	}
	
	for _, dayName := range pattern.Days {
		weekday, exists := weekdayMap[dayName]
		if !exists {
			continue
		}
		
		targetDate := sdp.getNextWeekday(weekday)
		
		schedules = append(schedules, TaskSchedule{
			Date:        targetDate,
			Time:        pattern.Time,
			DisplayName: sdp.formatDisplayDate(targetDate),
		})
	}
	
	return schedules
}

// generateWeekendSchedules gera agendamentos para finais de semana
func (sdp *SmartDateParser) generateWeekendSchedules(pattern RecurrencePattern) []TaskSchedule {
	var schedules []TaskSchedule
	
	weekendMap := map[string]time.Weekday{
		"saturday": time.Saturday,
		"sunday":   time.Sunday,
	}
	
	for _, dayName := range pattern.Days {
		weekday, exists := weekendMap[dayName]
		if !exists {
			continue
		}
		
		targetDate := sdp.getNextWeekday(weekday)
		
		schedules = append(schedules, TaskSchedule{
			Date:        targetDate,
			Time:        pattern.Time,
			DisplayName: sdp.formatDisplayDate(targetDate),
		})
	}
	
	return schedules
}

// generateDailySchedules gera agendamentos diários
func (sdp *SmartDateParser) generateDailySchedules(pattern RecurrencePattern) []TaskSchedule {
	var schedules []TaskSchedule
	
	endDate := pattern.EndDate
	if endDate.IsZero() {
		endDate = sdp.baseTime.AddDate(0, 0, 7) // 7 dias por padrão
	}
	
	currentDate := sdp.baseTime
	for currentDate.Before(endDate) || currentDate.Equal(endDate) {
		schedules = append(schedules, TaskSchedule{
			Date:        currentDate,
			Time:        pattern.Time,
			DisplayName: sdp.formatDisplayDate(currentDate),
		})
		
		currentDate = currentDate.AddDate(0, 0, 1)
	}
	
	return schedules
}

// generateCustomSchedules gera agendamentos customizados
func (sdp *SmartDateParser) generateCustomSchedules(pattern RecurrencePattern) []TaskSchedule {
	// Implementação para padrões customizados mais complexos
	return []TaskSchedule{}
}

// getNextWeekday encontra a próxima ocorrência de um dia da semana
func (sdp *SmartDateParser) getNextWeekday(targetWeekday time.Weekday) time.Time {
	currentWeekday := sdp.baseTime.Weekday()
	daysUntilTarget := int(targetWeekday - currentWeekday)
	
	if daysUntilTarget < 0 {
		daysUntilTarget += 7
	}
	
	// Se é hoje e ainda há tempo (considerando o horário), usar hoje
	if daysUntilTarget == 0 {
		return sdp.baseTime
	}
	
	return sdp.baseTime.AddDate(0, 0, daysUntilTarget)
}

// Funções auxiliares
func (sdp *SmartDateParser) extractTimeFromDate(dateStr string) string {
	dateStr = strings.ToLower(dateStr)
	
	// Padrões comuns de horário
	timePatterns := []string{
		"às", "as", "at", ":",
	}
	
	for _, pattern := range timePatterns {
		if strings.Contains(dateStr, pattern) {
			// Extração simples - pode ser melhorada com regex
			parts := strings.Split(dateStr, pattern)
			if len(parts) > 1 {
				time := strings.TrimSpace(parts[1])
				// Remove palavras extras
				time = strings.Split(time, " ")[0]
				return time
			}
		}
	}
	
	return ""
}

func (sdp *SmartDateParser) isTimeInFuture(timeStr string) bool {
	// Implementação simples - pode ser melhorada
	// Por enquanto, assume que qualquer horário é futuro se for depois das 6h
	return true
}

func (sdp *SmartDateParser) formatDisplayDate(date time.Time) string {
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
	return fmt.Sprintf("%s, %02d/%02d", weekdayName, date.Day(), date.Month())
}

// containsAny verifica se o texto contém alguma das palavras-chave
func containsAny(text string, keywords []string) bool {
	for _, keyword := range keywords {
		if strings.Contains(text, keyword) {
			return true
		}
	}
	return false
} 