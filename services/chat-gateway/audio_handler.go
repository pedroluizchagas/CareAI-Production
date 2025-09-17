package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"strings"
	"time"
)

// AudioMessage representa uma mensagem de áudio
type AudioMessage struct {
	ID           string `json:"id"`
	UserID       string `json:"user_id"`
	AudioData    string `json:"audio_data"` // Base64 encoded
	AudioFormat  string `json:"audio_format"` // MIME type
	Duration     int    `json:"duration,omitempty"` // em milissegundos
	Type         string `json:"type"` // "audio"
	Timestamp    time.Time `json:"timestamp"`
	CorrelationID string `json:"correlation_id"`
}

// AudioTranscriptionResponse representa a resposta da transcrição
type AudioTranscriptionResponse struct {
	Transcription struct {
		Text       string  `json:"text"`
		Confidence float64 `json:"confidence"`
		Language   string  `json:"language"`
	} `json:"transcription"`
	NLU struct {
		Intent     string                 `json:"intent"`
		Confidence float64                `json:"confidence"`
		Entities   map[string]interface{} `json:"entities"`
		Response   string                 `json:"response"`
	} `json:"nlu"`
	CombinedConfidence float64 `json:"combined_confidence"`
	ProcessingType     string  `json:"processing_type"`
}

// AudioHandler lida com processamento de mensagens de áudio
type AudioHandler struct {
	nluBaseURL string
	httpClient *http.Client
}

// NewAudioHandler cria um novo handler de áudio
func NewAudioHandler(nluBaseURL string) *AudioHandler {
	return &AudioHandler{
		nluBaseURL: nluBaseURL,
		httpClient: &http.Client{
			Timeout: 45 * time.Second, // Timeout maior para processamento de áudio
		},
	}
}

// ProcessAudioMessage processa uma mensagem de áudio
func (ah *AudioHandler) ProcessAudioMessage(audioMsg AudioMessage) (Response, error) {
	log.Printf("Processando mensagem de áudio: user_id=%s, format=%s", 
		audioMsg.UserID, audioMsg.AudioFormat)
	
	// Verifica se o formato de áudio é suportado
	if !ah.isAudioFormatSupported(audioMsg.AudioFormat) {
		return Response{}, fmt.Errorf("formato de áudio não suportado: %s", audioMsg.AudioFormat)
	}
	
	// Decodifica o áudio base64
	audioBytes, err := base64.StdEncoding.DecodeString(audioMsg.AudioData)
	if err != nil {
		return Response{}, fmt.Errorf("erro ao decodificar áudio base64: %w", err)
	}
	
	// Envia para transcrição no NLU Pipeline
	transcriptionResp, err := ah.transcribeAudio(audioBytes, audioMsg.AudioFormat, audioMsg.UserID)
	if err != nil {
		return Response{}, fmt.Errorf("erro na transcrição: %w", err)
	}
	
	// Converte resposta para formato do Chat Gateway
	response := Response{
		ID:           generateID(),
		Content:      ah.formatAudioResponse(transcriptionResp),
		Type:         "audio_response",
		Intent:       transcriptionResp.NLU.Intent,
		Confidence:   transcriptionResp.CombinedConfidence,
		Timestamp:    time.Now(),
		CorrelationID: audioMsg.CorrelationID,
		Suggestions:  []string{"Falar novamente", "Digitar mensagem", "Ver comandos de voz"},
	}
	
	log.Printf("Áudio processado com sucesso: intent=%s, confidence=%.2f, text='%s'",
		transcriptionResp.NLU.Intent, 
		transcriptionResp.CombinedConfidence,
		transcriptionResp.Transcription.Text)
	
	return response, nil
}

// transcribeAudio envia áudio para o NLU Pipeline para transcrição
func (ah *AudioHandler) transcribeAudio(audioData []byte, audioFormat, userID string) (*AudioTranscriptionResponse, error) {
	// Cria buffer para multipart form
	var requestBody bytes.Buffer
	writer := multipart.NewWriter(&requestBody)
	
	// Adiciona o arquivo de áudio
	audioWriter, err := writer.CreateFormFile("audio", "audio"+ah.getFileExtension(audioFormat))
	if err != nil {
		return nil, fmt.Errorf("erro ao criar form file: %w", err)
	}
	
	if _, err := audioWriter.Write(audioData); err != nil {
		return nil, fmt.Errorf("erro ao escrever dados de áudio: %w", err)
	}
	
	// Adiciona user_id se fornecido
	if userID != "" {
		if err := writer.WriteField("user_id", userID); err != nil {
			return nil, fmt.Errorf("erro ao adicionar user_id: %w", err)
		}
	}
	
	// Fecha o writer
	if err := writer.Close(); err != nil {
		return nil, fmt.Errorf("erro ao fechar multipart writer: %w", err)
	}
	
	// Cria requisição HTTP
	url := fmt.Sprintf("%s/transcribe", ah.nluBaseURL)
	req, err := http.NewRequest("POST", url, &requestBody)
	if err != nil {
		return nil, fmt.Errorf("erro ao criar requisição: %w", err)
	}
	
	req.Header.Set("Content-Type", writer.FormDataContentType())
	
	// Faz a requisição
	resp, err := ah.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("erro na requisição HTTP: %w", err)
	}
	defer resp.Body.Close()
	
	// Lê a resposta
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("erro ao ler resposta: %w", err)
	}
	
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("erro na API de transcrição (status %d): %s", resp.StatusCode, string(respBody))
	}
	
	// Parse da resposta JSON
	var transcriptionResp AudioTranscriptionResponse
	if err := json.Unmarshal(respBody, &transcriptionResp); err != nil {
		return nil, fmt.Errorf("erro ao fazer parse da resposta: %w", err)
	}
	
	return &transcriptionResp, nil
}

// formatAudioResponse formata a resposta para o usuário
func (ah *AudioHandler) formatAudioResponse(resp *AudioTranscriptionResponse) string {
	transcribedText := resp.Transcription.Text
	nluResponse := resp.NLU.Response
	confidence := resp.CombinedConfidence
	
	// Se a confiança é alta e há uma resposta do NLU, usa ela
	if confidence >= 0.7 && nluResponse != "" {
		return fmt.Sprintf("🎙️ Entendi: \"%s\"\n\n%s", transcribedText, nluResponse)
	}
	
	// Se a confiança é média, mostra o que entendeu e pede confirmação
	if confidence >= 0.5 {
		return fmt.Sprintf("🎙️ Acredito que você disse: \"%s\"\n\nIsso está correto? Posso ajudar com isso?", transcribedText)
	}
	
	// Se a confiança é baixa, pede para repetir
	return fmt.Sprintf("🎙️ Desculpe, não consegui entender claramente o áudio.\n\nParece que você disse: \"%s\"\n\nPoderia repetir ou digitar sua mensagem?", transcribedText)
}

// isAudioFormatSupported verifica se o formato de áudio é suportado
func (ah *AudioHandler) isAudioFormatSupported(format string) bool {
	supportedFormats := map[string]bool{
		"audio/mpeg":  true, // MP3
		"audio/mp4":   true, // M4A
		"audio/wav":   true, // WAV
		"audio/webm":  true, // WebM
		"audio/ogg":   true, // OGG
		"audio/flac":  true, // FLAC
		"audio/x-m4a": true, // M4A variant
	}
	
	return supportedFormats[strings.ToLower(format)]
}

// getFileExtension retorna a extensão do arquivo baseada no MIME type
func (ah *AudioHandler) getFileExtension(mimeType string) string {
	extensions := map[string]string{
		"audio/mpeg":  ".mp3",
		"audio/mp4":   ".m4a", 
		"audio/wav":   ".wav",
		"audio/webm":  ".webm",
		"audio/ogg":   ".ogg",
		"audio/flac":  ".flac",
		"audio/x-m4a": ".m4a",
	}
	
	if ext, ok := extensions[strings.ToLower(mimeType)]; ok {
		return ext
	}
	
	return ".audio" // Fallback
}

// GetSupportedFormats retorna lista de formatos suportados
func (ah *AudioHandler) GetSupportedFormats() []string {
	return []string{
		"audio/mpeg",  // MP3
		"audio/mp4",   // M4A  
		"audio/wav",   // WAV
		"audio/webm",  // WebM (recomendado para web)
		"audio/ogg",   // OGG
		"audio/flac",  // FLAC
	}
} 