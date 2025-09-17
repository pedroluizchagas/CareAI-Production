package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// APIClient cliente HTTP para comunicação com API Gateway
type APIClient struct {
	baseURL    string
	httpClient *http.Client
}

// TaskCreateRequest estrutura para criação de tarefas
type TaskCreateRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Priority    string `json:"priority"`
	Category    string `json:"category"`
	DueDate     string `json:"due_date,omitempty"`
	UserID      string `json:"user_id"`
}

// TaskResponse estrutura de resposta da API
type TaskResponse struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Priority    string    `json:"priority"`
	Category    string    `json:"category"`
	Completed   bool      `json:"completed"`
	DueDate     string    `json:"due_date,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// EventCreateRequest estrutura para criação de eventos
type EventCreateRequest struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Date        string   `json:"date"`
	Time        string   `json:"time"`
	Duration    int      `json:"duration"`
	Location    string   `json:"location"`
	Type        string   `json:"type"`
	AllDay      bool     `json:"all_day"`
	Recurring   bool     `json:"recurring"`
	UserID      string   `json:"user_id"`
}

// NewAPIClient cria uma nova instância do cliente da API
func NewAPIClient(baseURL string) *APIClient {
	return &APIClient{
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// CreateTask cria uma nova tarefa via API Gateway
func (api *APIClient) CreateTask(userID string, taskData TaskCreateRequest) (*TaskResponse, error) {
	taskData.UserID = userID
	
	jsonData, err := json.Marshal(taskData)
	if err != nil {
		return nil, fmt.Errorf("erro ao serializar dados da tarefa: %w", err)
	}

	req, err := http.NewRequest("POST", api.baseURL+"/api/tasks", bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, fmt.Errorf("erro ao criar requisição: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	// TODO: Adicionar Authorization header com JWT token
	// req.Header.Set("Authorization", "Bearer " + userToken)

	resp, err := api.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("erro ao fazer requisição: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusCreated {
		return nil, fmt.Errorf("erro na API: status %d", resp.StatusCode)
	}

	var taskResponse TaskResponse
	if err := json.NewDecoder(resp.Body).Decode(&taskResponse); err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta: %w", err)
	}

	return &taskResponse, nil
}

// ListTasks lista as tarefas do usuário
func (api *APIClient) ListTasks(userID string) ([]TaskResponse, error) {
	req, err := http.NewRequest("GET", api.baseURL+"/api/tasks", nil)
	if err != nil {
		return nil, fmt.Errorf("erro ao criar requisição: %w", err)
	}

	// TODO: Adicionar Authorization header com JWT token
	// req.Header.Set("Authorization", "Bearer " + userToken)

	resp, err := api.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("erro ao fazer requisição: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("erro na API: status %d", resp.StatusCode)
	}

	var tasks []TaskResponse
	if err := json.NewDecoder(resp.Body).Decode(&tasks); err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta: %w", err)
	}

	return tasks, nil
}

// UpdateTask atualiza uma tarefa existente
func (api *APIClient) UpdateTask(userID, taskID string, taskData TaskCreateRequest) (*TaskResponse, error) {
	taskData.UserID = userID
	
	jsonData, err := json.Marshal(taskData)
	if err != nil {
		return nil, fmt.Errorf("erro ao serializar dados da tarefa: %w", err)
	}

	req, err := http.NewRequest("PUT", api.baseURL+"/api/tasks/"+taskID, bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, fmt.Errorf("erro ao criar requisição: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	// TODO: Adicionar Authorization header com JWT token

	resp, err := api.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("erro ao fazer requisição: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("erro na API: status %d", resp.StatusCode)
	}

	var taskResponse TaskResponse
	if err := json.NewDecoder(resp.Body).Decode(&taskResponse); err != nil {
		return nil, fmt.Errorf("erro ao decodificar resposta: %w", err)
	}

	return &taskResponse, nil
}

// DeleteTask remove uma tarefa
func (api *APIClient) DeleteTask(userID, taskID string) error {
	req, err := http.NewRequest("DELETE", api.baseURL+"/api/tasks/"+taskID, nil)
	if err != nil {
		return fmt.Errorf("erro ao criar requisição: %w", err)
	}

	// TODO: Adicionar Authorization header com JWT token

	resp, err := api.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("erro ao fazer requisição: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusNoContent {
		return fmt.Errorf("erro na API: status %d", resp.StatusCode)
	}

	return nil
}

// CreateEvent cria um novo evento via API Gateway
func (api *APIClient) CreateEvent(userID string, eventData EventCreateRequest) error {
	eventData.UserID = userID
	
	jsonData, err := json.Marshal(eventData)
	if err != nil {
		return fmt.Errorf("erro ao serializar dados do evento: %w", err)
	}

	req, err := http.NewRequest("POST", api.baseURL+"/api/events", bytes.NewBuffer(jsonData))
	if err != nil {
		return fmt.Errorf("erro ao criar requisição: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	// TODO: Adicionar Authorization header com JWT token

	resp, err := api.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("erro ao fazer requisição: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusCreated {
		return fmt.Errorf("erro na API: status %d", resp.StatusCode)
	}

	return nil
} 