package models

import (
	"database/sql"
	"time"
)

// User representa um usuário do sistema
type User struct {
	ID               string         `json:"id" db:"id" validate:"required,uuid"`
	Name             string         `json:"name" db:"name" validate:"required,min=2,max=100"`
	Email            string         `json:"email" db:"email" validate:"required,email"`
	Password         string         `json:"-" db:"password_hash" validate:"required,min=8"`
	Avatar           sql.NullString `json:"avatar" db:"avatar"`
	Phone            sql.NullString `json:"phone" db:"phone"`
	BirthDate        *time.Time     `json:"birth_date" db:"birth_date"`
	Location         sql.NullString `json:"location" db:"location"`
	Occupation       sql.NullString `json:"occupation" db:"occupation"`
	Bio              sql.NullString `json:"bio" db:"bio"`
	Website          sql.NullString `json:"website" db:"website"`
	Locale           string         `json:"locale" db:"locale" validate:"omitempty,len=5"`
	Timezone         string         `json:"timezone" db:"timezone" validate:"omitempty,max=50"`
	EmailVerifiedAt  *time.Time     `json:"email_verified_at" db:"email_verified_at"`
	PhoneVerifiedAt  *time.Time     `json:"phone_verified_at" db:"phone_verified_at"`
	CreatedAt        time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt        time.Time      `json:"updated_at" db:"updated_at"`
	LastActiveAt     time.Time      `json:"last_active_at" db:"last_active_at"`
}

// UserSession representa uma sessão de usuário para refresh tokens
type UserSession struct {
	ID               string         `json:"id" db:"id"`
	UserID           string         `json:"user_id" db:"user_id"`
	RefreshTokenHash string         `json:"-" db:"refresh_token_hash"`
	DeviceInfo       sql.NullString `json:"device_info" db:"device_info"`
	IPAddress        sql.NullString `json:"ip_address" db:"ip_address"`
	UserAgent        sql.NullString `json:"user_agent" db:"user_agent"`
	ExpiresAt        time.Time      `json:"expires_at" db:"expires_at"`
	CreatedAt        time.Time      `json:"created_at" db:"created_at"`
	LastUsedAt       time.Time      `json:"last_used_at" db:"last_used_at"`
}

// RateLimit representa controle de rate limiting
type RateLimit struct {
	ID          string     `json:"id" db:"id"`
	Key         string     `json:"key" db:"key"`
	Attempts    int        `json:"attempts" db:"attempts"`
	BlockedUntil *time.Time `json:"blocked_until" db:"blocked_until"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`
}

// Task representa uma tarefa
type Task struct {
	ID          string     `json:"id" db:"id" validate:"required,uuid"`
	UserID      string     `json:"user_id" db:"user_id" validate:"required,uuid"`
	Title       string     `json:"title" db:"title" validate:"required,min=1,max=200"`
	Description string     `json:"description" db:"description"`
	Priority    string     `json:"priority" db:"priority" validate:"oneof=LOW MEDIUM HIGH CRITICAL"`
	Category    string     `json:"category" db:"category" validate:"required"`
	Completed   bool       `json:"completed" db:"completed"`
	DueDate     *time.Time `json:"due_date" db:"due_date"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`
}

// Note representa uma nota
type Note struct {
	ID        string    `json:"id" db:"id" validate:"required,uuid"`
	UserID    string    `json:"user_id" db:"user_id" validate:"required,uuid"`
	Title     string    `json:"title" db:"title" validate:"required,min=1,max=200"`
	Content   string    `json:"content" db:"content"`
	Category  string    `json:"category" db:"category" validate:"required"`
	Tags      []string  `json:"tags" db:"tags"`
	Favorite  bool      `json:"favorite" db:"favorite"`
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
}

// Goal representa uma meta
type Goal struct {
	ID          string     `json:"id" db:"id" validate:"required,uuid"`
	UserID      string     `json:"user_id" db:"user_id" validate:"required,uuid"`
	Title       string     `json:"title" db:"title" validate:"required,min=1,max=200"`
	Description string     `json:"description" db:"description"`
	Target      float64    `json:"target" db:"target" validate:"required,gt=0"`
	Current     float64    `json:"current" db:"current" validate:"gte=0"`
	Unit        string     `json:"unit" db:"unit" validate:"required"`
	Category    string     `json:"category" db:"category" validate:"required"`
	Priority    string     `json:"priority" db:"priority" validate:"oneof=LOW MEDIUM HIGH CRITICAL"`
	Completed   bool       `json:"completed" db:"completed"`
	DueDate     *time.Time `json:"due_date" db:"due_date"`
	CreatedAt   time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at" db:"updated_at"`
}

// Event representa um evento/compromisso
type Event struct {
	ID             string    `json:"id" db:"id" validate:"required,uuid"`
	UserID         string    `json:"user_id" db:"user_id" validate:"required,uuid"`
	Title          string    `json:"title" db:"title" validate:"required,min=1,max=200"`
	Description    string    `json:"description" db:"description"`
	Date           string    `json:"date" db:"date" validate:"required"`
	Time           string    `json:"time" db:"time"`
	Duration       int       `json:"duration" db:"duration" validate:"gte=0"`
	Location       string    `json:"location" db:"location"`
	Type           string    `json:"type" db:"type" validate:"oneof=meeting task reminder personal work health other"`
	Participants   []string  `json:"participants" db:"participants"`
	AllDay         bool      `json:"all_day" db:"all_day"`
	Recurring      bool      `json:"recurring" db:"recurring"`
	RecurrenceType string    `json:"recurrence_type" db:"recurrence_type" validate:"omitempty,oneof=daily weekly monthly"`
	CreatedAt      time.Time `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time `json:"updated_at" db:"updated_at"`
}

// Transaction representa uma transação financeira
type Transaction struct {
	ID             string    `json:"id" db:"id" validate:"required,uuid"`
	UserID         string    `json:"user_id" db:"user_id" validate:"required,uuid"`
	Type           string    `json:"type" db:"type" validate:"oneof=income expense"`
	Amount         float64   `json:"amount" db:"amount" validate:"required,gt=0"`
	Description    string    `json:"description" db:"description" validate:"required"`
	Category       string    `json:"category" db:"category" validate:"required"`
	Date           string    `json:"date" db:"date" validate:"required"`
	Recurring      bool      `json:"recurring" db:"recurring"`
	RecurringType  string    `json:"recurring_type" db:"recurring_type" validate:"omitempty,oneof=daily weekly monthly"`
	CreatedAt      time.Time `json:"created_at" db:"created_at"`
	UpdatedAt      time.Time `json:"updated_at" db:"updated_at"`
}

// Budget representa um orçamento
type Budget struct {
	ID        string    `json:"id" db:"id" validate:"required,uuid"`
	UserID    string    `json:"user_id" db:"user_id" validate:"required,uuid"`
	Category  string    `json:"category" db:"category" validate:"required"`
	Limit     float64   `json:"limit" db:"limit" validate:"required,gt=0"`
	Spent     float64   `json:"spent" db:"spent" validate:"gte=0"`
	Period    string    `json:"period" db:"period" validate:"oneof=weekly monthly"`
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
}

// Conversation representa uma conversa de chat
type Conversation struct {
	ID        string    `json:"id" db:"id" validate:"required,uuid"`
	UserID    string    `json:"user_id" db:"user_id" validate:"required,uuid"`
	Title     string    `json:"title" db:"title"`
	CreatedAt time.Time `json:"created_at" db:"created_at"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at"`
}

// Message representa uma mensagem de chat
type Message struct {
	ID             string    `json:"id" db:"id" validate:"required,uuid"`
	ConversationID string    `json:"conversation_id" db:"conversation_id" validate:"required,uuid"`
	Role           string    `json:"role" db:"role" validate:"oneof=user assistant system"`
	Content        string    `json:"content" db:"content" validate:"required"`
	CreatedAt      time.Time `json:"created_at" db:"created_at"`
}

// Settings representa as configurações do usuário
type Settings struct {
	ID           string                 `json:"id" db:"id" validate:"required,uuid"`
	UserID       string                 `json:"user_id" db:"user_id" validate:"required,uuid"`
	Notifications map[string]interface{} `json:"notifications" db:"notifications"`
	Appearance   map[string]interface{}  `json:"appearance" db:"appearance"`
	Privacy      map[string]interface{}  `json:"privacy" db:"privacy"`
	General      map[string]interface{}  `json:"general" db:"general"`
	CreatedAt    time.Time              `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time              `json:"updated_at" db:"updated_at"`
}

// LoginRequest representa uma requisição de login
type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

// RegisterRequest representa uma requisição de registro
type RegisterRequest struct {
	Name     string `json:"name" validate:"required,min=2,max=100"`
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required,min=8,max=128"`
	Phone    string `json:"phone,omitempty" validate:"omitempty,min=10,max=20"`
	Locale   string `json:"locale,omitempty" validate:"omitempty,len=5"`
	Timezone string `json:"timezone,omitempty" validate:"omitempty,max=50"`
}

// RefreshTokenRequest representa uma requisição de refresh token
type RefreshTokenRequest struct {
	RefreshToken string `json:"refresh_token" validate:"required"`
}

// AuthResponse representa uma resposta de autenticação
type AuthResponse struct {
	User         *User  `json:"user"`
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
}

// UserStats representa estatísticas do usuário
type UserStats struct {
	TasksCompleted     int     `json:"tasks_completed"`
	NotesCreated       int     `json:"notes_created"`
	GoalsAchieved      int     `json:"goals_achieved"`
	DaysActive         int     `json:"days_active"`
	CurrentStreak      int     `json:"current_streak"`
	ProductivityScore  float64 `json:"productivity_score"`
} 