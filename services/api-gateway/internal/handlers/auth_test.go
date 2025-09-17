package handlers

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"api-gateway/internal/auth"
	"api-gateway/internal/models"
)

// TestDatabase representa uma conexao de teste com o banco
type TestDatabase struct {
	db *sql.DB
}

// setupTestDB configura um banco de dados de teste em memoria
func setupTestDB(t *testing.T) *TestDatabase {
	// Para testes, usaremos SQLite em memoria
	db, err := sql.Open("sqlite3", ":memory:")
	require.NoError(t, err)

	// Criar tabelas de teste
	createTablesSQL := `
	CREATE TABLE users (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		email TEXT UNIQUE NOT NULL,
		password_hash TEXT NOT NULL,
		phone TEXT,
		locale TEXT DEFAULT 'pt-BR',
		timezone TEXT DEFAULT 'UTC',
		email_verified_at DATETIME,
		phone_verified_at DATETIME,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);

	CREATE TABLE user_sessions (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL,
		refresh_token_hash TEXT NOT NULL,
		device_info TEXT,
		ip_address TEXT,
		user_agent TEXT,
		expires_at DATETIME NOT NULL,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
	);

	CREATE TABLE rate_limits (
		id TEXT PRIMARY KEY,
		key TEXT NOT NULL UNIQUE,
		attempts INTEGER DEFAULT 0,
		blocked_until DATETIME,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	`

	_, err = db.Exec(createTablesSQL)
	require.NoError(t, err)

	return &TestDatabase{db: db}
}

// cleanup limpa o banco de teste
func (td *TestDatabase) cleanup() {
	td.db.Close()
}

// setupTestHandler configura um handler de teste
func setupTestHandler(t *testing.T, testDB *TestDatabase) *AuthHandlerEnhanced {
	logger := zerolog.New(nil).Level(zerolog.Disabled)
	jwtService := auth.NewJWTService("test-secret-key-for-testing-only")
	
	return NewAuthHandlerEnhanced(testDB.db, jwtService, &logger)
}

// createTestUser cria um usuario de teste no banco
func createTestUser(t *testing.T, db *sql.DB) models.User {
	user := models.User{
		ID:           "test-user-id",
		Name:         "Test User",
		Email:        "test@example.com",
		Password:     "$argon2id$v=19$m=65536,t=3,p=4$test$hash", // Hash de teste
		Locale:       "pt-BR",
		Timezone:     "America/Sao_Paulo",
		CreatedAt:    time.Now(),
		UpdatedAt:    time.Now(),
		LastActiveAt: time.Now(),
	}

	_, err := db.Exec(`
		INSERT INTO users (id, name, email, password_hash, locale, timezone, created_at, updated_at, last_active_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, user.ID, user.Name, user.Email, user.Password, user.Locale, user.Timezone, 
		user.CreatedAt, user.UpdatedAt, user.LastActiveAt)
	
	require.NoError(t, err)
	return user
}

// TestAuthHandlerEnhanced_Register testa o endpoint de registro
func TestAuthHandlerEnhanced_Register(t *testing.T) {
	testDB := setupTestDB(t)
	defer testDB.cleanup()

	handler := setupTestHandler(t, testDB)
	gin.SetMode(gin.TestMode)

	tests := []struct {
		name           string
		requestBody    models.RegisterRequest
		expectedStatus int
		expectedError  string
	}{
		{
			name: "registro_valido",
			requestBody: models.RegisterRequest{
				Name:     "João Silva",
				Email:    "joao@example.com",
				Password: "MinhaSenh@Forte123!",
				Phone:    "11999887766",
				Locale:   "pt-BR",
				Timezone: "America/Sao_Paulo",
			},
			expectedStatus: http.StatusCreated,
		},
		{
			name: "email_duplicado",
			requestBody: models.RegisterRequest{
				Name:     "Another User",
				Email:    "joao@example.com", // Email ja usado no teste anterior
				Password: "MinhaSenh@Forte123!",
			},
			expectedStatus: http.StatusConflict,
			expectedError:  "Email already exists",
		},
		{
			name: "senha_fraca",
			requestBody: models.RegisterRequest{
				Name:     "Test User",
				Email:    "test2@example.com",
				Password: "123", // Senha muito fraca
			},
			expectedStatus: http.StatusBadRequest,
			expectedError:  "Password too weak",
		},
		{
			name: "dados_invalidos",
			requestBody: models.RegisterRequest{
				Name:     "", // Nome vazio
				Email:    "invalid-email",
				Password: "short",
			},
			expectedStatus: http.StatusBadRequest,
			expectedError:  "Validation failed",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Preparar request
			jsonBody, err := json.Marshal(tt.requestBody)
			require.NoError(t, err)

			req := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewBuffer(jsonBody))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("User-Agent", "test-agent")

			// Preparar response recorder
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = req

			// Executar handler
			handler.Register(c)

			// Verificar status code
			assert.Equal(t, tt.expectedStatus, w.Code)

			// Verificar resposta
			var response map[string]interface{}
			err = json.Unmarshal(w.Body.Bytes(), &response)
			require.NoError(t, err)

			if tt.expectedError != "" {
				assert.Contains(t, response["error"].(string), tt.expectedError)
			} else {
				// Sucesso - verificar tokens
				assert.NotEmpty(t, response["access_token"])
				assert.NotEmpty(t, response["refresh_token"])
				assert.NotNil(t, response["user"])
			}
		})
	}
}

// TestAuthHandlerEnhanced_Login testa o endpoint de login
func TestAuthHandlerEnhanced_Login(t *testing.T) {
	testDB := setupTestDB(t)
	defer testDB.cleanup()

	handler := setupTestHandler(t, testDB)
	gin.SetMode(gin.TestMode)

	// Criar usuario de teste
	testUser := createTestUser(t, testDB.db)

	tests := []struct {
		name           string
		requestBody    models.LoginRequest
		expectedStatus int
		expectedError  string
	}{
		{
			name: "login_valido",
			requestBody: models.LoginRequest{
				Email:    testUser.Email,
				Password: "password123", // Senha que corresponde ao hash de teste
			},
			expectedStatus: http.StatusOK,
		},
		{
			name: "senha_incorreta",
			requestBody: models.LoginRequest{
				Email:    testUser.Email,
				Password: "senha_errada",
			},
			expectedStatus: http.StatusUnauthorized,
			expectedError:  "Invalid email or password",
		},
		{
			name: "usuario_inexistente",
			requestBody: models.LoginRequest{
				Email:    "inexistente@example.com",
				Password: "qualquer_senha",
			},
			expectedStatus: http.StatusUnauthorized,
			expectedError:  "Invalid email or password",
		},
		{
			name: "dados_invalidos",
			requestBody: models.LoginRequest{
				Email:    "email-invalido",
				Password: "",
			},
			expectedStatus: http.StatusBadRequest,
			expectedError:  "Validation failed",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Preparar request
			jsonBody, err := json.Marshal(tt.requestBody)
			require.NoError(t, err)

			req := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewBuffer(jsonBody))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("User-Agent", "test-agent")

			// Preparar response recorder
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = req

			// Executar handler
			handler.Login(c)

			// Verificar status code
			assert.Equal(t, tt.expectedStatus, w.Code)

			// Verificar resposta
			var response map[string]interface{}
			err = json.Unmarshal(w.Body.Bytes(), &response)
			require.NoError(t, err)

			if tt.expectedError != "" {
				assert.Contains(t, response["error"].(string), tt.expectedError)
			} else {
				// Sucesso - verificar tokens
				assert.NotEmpty(t, response["access_token"])
				assert.NotEmpty(t, response["refresh_token"])
				assert.NotNil(t, response["user"])
			}
		})
	}
}

// TestAuthHandlerEnhanced_RefreshToken testa o endpoint de refresh token
func TestAuthHandlerEnhanced_RefreshToken(t *testing.T) {
	testDB := setupTestDB(t)
	defer testDB.cleanup()

	handler := setupTestHandler(t, testDB)
	gin.SetMode(gin.TestMode)

	// Criar usuario e sessao de teste
	testUser := createTestUser(t, testDB.db)
	
	// Criar sessao valida
	sessionID := "test-session-id"
	tokenHash := "test-token-hash"
	expiresAt := time.Now().Add(24 * time.Hour)

	_, err := testDB.db.Exec(`
		INSERT INTO user_sessions (id, user_id, refresh_token_hash, expires_at)
		VALUES (?, ?, ?, ?)
	`, sessionID, testUser.ID, tokenHash, expiresAt)
	require.NoError(t, err)

	tests := []struct {
		name           string
		requestBody    models.RefreshTokenRequest
		expectedStatus int
		expectedError  string
	}{
		{
			name: "refresh_valido",
			requestBody: models.RefreshTokenRequest{
				RefreshToken: "test-refresh-token", // Token que gera o hash de teste
			},
			expectedStatus: http.StatusOK,
		},
		{
			name: "token_invalido",
			requestBody: models.RefreshTokenRequest{
				RefreshToken: "token-invalido",
			},
			expectedStatus: http.StatusUnauthorized,
			expectedError:  "Invalid refresh token",
		},
		{
			name: "token_vazio",
			requestBody: models.RefreshTokenRequest{
				RefreshToken: "",
			},
			expectedStatus: http.StatusBadRequest,
			expectedError:  "Validation failed",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Preparar request
			jsonBody, err := json.Marshal(tt.requestBody)
			require.NoError(t, err)

			req := httptest.NewRequest(http.MethodPost, "/api/auth/refresh", bytes.NewBuffer(jsonBody))
			req.Header.Set("Content-Type", "application/json")

			// Preparar response recorder
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = req

			// Executar handler
			handler.RefreshToken(c)

			// Verificar status code
			assert.Equal(t, tt.expectedStatus, w.Code)

			// Verificar resposta
			var response map[string]interface{}
			err = json.Unmarshal(w.Body.Bytes(), &response)
			require.NoError(t, err)

			if tt.expectedError != "" {
				assert.Contains(t, response["error"].(string), tt.expectedError)
			} else {
				// Sucesso - verificar novo access token
				assert.NotEmpty(t, response["access_token"])
			}
		})
	}
}

// TestAuthHandlerEnhanced_Logout testa o endpoint de logout
func TestAuthHandlerEnhanced_Logout(t *testing.T) {
	testDB := setupTestDB(t)
	defer testDB.cleanup()

	handler := setupTestHandler(t, testDB)
	gin.SetMode(gin.TestMode)

	// Criar usuario e sessao de teste
	testUser := createTestUser(t, testDB.db)
	
	sessionID := "test-session-id"
	tokenHash := "test-token-hash"
	expiresAt := time.Now().Add(24 * time.Hour)

	_, err := testDB.db.Exec(`
		INSERT INTO user_sessions (id, user_id, refresh_token_hash, expires_at)
		VALUES (?, ?, ?, ?)
	`, sessionID, testUser.ID, tokenHash, expiresAt)
	require.NoError(t, err)

	tests := []struct {
		name           string
		requestBody    models.RefreshTokenRequest
		expectedStatus int
	}{
		{
			name: "logout_valido",
			requestBody: models.RefreshTokenRequest{
				RefreshToken: "test-refresh-token",
			},
			expectedStatus: http.StatusOK,
		},
		{
			name: "logout_token_invalido", // Deve retornar sucesso (idempotencia)
			requestBody: models.RefreshTokenRequest{
				RefreshToken: "token-inexistente",
			},
			expectedStatus: http.StatusOK,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Preparar request
			jsonBody, err := json.Marshal(tt.requestBody)
			require.NoError(t, err)

			req := httptest.NewRequest(http.MethodDelete, "/api/auth/logout", bytes.NewBuffer(jsonBody))
			req.Header.Set("Content-Type", "application/json")

			// Preparar response recorder
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = req

			// Executar handler
			handler.Logout(c)

			// Verificar status code
			assert.Equal(t, tt.expectedStatus, w.Code)

			// Verificar resposta
			var response map[string]interface{}
			err = json.Unmarshal(w.Body.Bytes(), &response)
			require.NoError(t, err)

			assert.Equal(t, "Logged out successfully", response["message"])
		})
	}
}

// TestRateLimiting testa o rate limiting
func TestRateLimiting(t *testing.T) {
	testDB := setupTestDB(t)
	defer testDB.cleanup()

	handler := setupTestHandler(t, testDB)
	gin.SetMode(gin.TestMode)

	// Fazer multiplas tentativas de login com credenciais invalidas
	loginRequest := models.LoginRequest{
		Email:    "inexistente@example.com",
		Password: "senha_errada",
	}

	jsonBody, err := json.Marshal(loginRequest)
	require.NoError(t, err)

	// Fazer 6 tentativas (limite eh 5)
	for i := 0; i < 6; i++ {
		req := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("User-Agent", "test-agent")
		req.RemoteAddr = "127.0.0.1:12345" // IP fixo para rate limiting

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = req

		handler.Login(c)

		if i < 5 {
			// Primeiras 5 tentativas devem retornar 401 (credenciais invalidas)
			assert.Equal(t, http.StatusUnauthorized, w.Code)
		} else {
			// 6a tentativa deve ser bloqueada por rate limiting
			assert.Equal(t, http.StatusTooManyRequests, w.Code)
		}
	}
}

// BenchmarkAuthHandlers_Register benchmark para registro
func BenchmarkAuthHandlers_Register(b *testing.B) {
	testDB := setupTestDB(&testing.T{})
	defer testDB.cleanup()

	handler := setupTestHandler(&testing.T{}, testDB)
	gin.SetMode(gin.TestMode)

	requestBody := models.RegisterRequest{
		Name:     "Benchmark User",
		Email:    "benchmark@example.com",
		Password: "MinhaSenh@Forte123!",
	}

	jsonBody, _ := json.Marshal(requestBody)

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		// Usar email unico para cada iteracao
		requestBody.Email = fmt.Sprintf("benchmark%d@example.com", i)
		jsonBody, _ = json.Marshal(requestBody)

		req := httptest.NewRequest(http.MethodPost, "/api/auth/register", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = req

		handler.Register(c)
	}
}

// BenchmarkAuthHandlers_Login benchmark para login
func BenchmarkAuthHandlers_Login(b *testing.B) {
	testDB := setupTestDB(&testing.T{})
	defer testDB.cleanup()

	handler := setupTestHandler(&testing.T{}, testDB)
	gin.SetMode(gin.TestMode)

	// Criar usuario de teste
	testUser := createTestUser(&testing.T{}, testDB.db)

	requestBody := models.LoginRequest{
		Email:    testUser.Email,
		Password: "password123",
	}

	jsonBody, _ := json.Marshal(requestBody)

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodPost, "/api/auth/login", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = req

		handler.Login(c)
	}
}
