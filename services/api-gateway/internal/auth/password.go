package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

// PasswordService gerencia hash e verificacao de senhas
type PasswordService struct {
	// Parametros do Argon2id (recomendacoes OWASP 2024)
	memory      uint32 // 64 MB
	iterations  uint32 // 3 iteracoes
	parallelism uint8  // 4 threads
	saltLength  uint32 // 16 bytes
	keyLength   uint32 // 32 bytes
}

// NewPasswordService cria uma nova instancia do servico de senhas
func NewPasswordService() *PasswordService {
	return &PasswordService{
		memory:      64 * 1024, // 64 MB
		iterations:  3,         // 3 iteracoes
		parallelism: 4,         // 4 threads
		saltLength:  16,        // 16 bytes de salt
		keyLength:   32,        // 32 bytes de hash
	}
}

// HashPassword gera um hash seguro da senha usando Argon2id
func (p *PasswordService) HashPassword(password string) (string, error) {
	// Gerar salt aleatorio
	salt := make([]byte, p.saltLength)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("failed to generate salt: %w", err)
	}

	// Gerar hash com Argon2id
	hash := argon2.IDKey([]byte(password), salt, p.iterations, p.memory, p.parallelism, p.keyLength)

	// Codificar em base64 para armazenamento
	saltB64 := base64.RawStdEncoding.EncodeToString(salt)
	hashB64 := base64.RawStdEncoding.EncodeToString(hash)

	// Formato: $argon2id$v=19$m=65536,t=3,p=4$salt$hash
	encodedHash := fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, p.memory, p.iterations, p.parallelism, saltB64, hashB64)

	return encodedHash, nil
}

// VerifyPassword verifica se a senha corresponde ao hash
func (p *PasswordService) VerifyPassword(password, encodedHash string) (bool, error) {
	// Parse do hash armazenado
	salt, hash, params, err := p.parseHash(encodedHash)
	if err != nil {
		return false, err
	}

	// Gerar hash da senha fornecida com os mesmos parametros
	testHash := argon2.IDKey([]byte(password), salt, params.iterations, params.memory, params.parallelism, p.keyLength)

	// Comparacao segura contra timing attacks
	return subtle.ConstantTimeCompare(hash, testHash) == 1, nil
}

// argon2Params parametros extraidos do hash
type argon2Params struct {
	memory      uint32
	iterations  uint32
	parallelism uint8
}

// parseHash extrai salt, hash e parametros do hash codificado
func (p *PasswordService) parseHash(encodedHash string) (salt, hash []byte, params argon2Params, err error) {
	// Formato esperado: $argon2id$v=19$m=65536,t=3,p=4$salt$hash
	parts := strings.Split(encodedHash, "$")
	if len(parts) != 6 {
		return nil, nil, argon2Params{}, fmt.Errorf("invalid hash format")
	}

	// Verificar algoritmo
	if parts[1] != "argon2id" {
		return nil, nil, argon2Params{}, fmt.Errorf("unsupported algorithm: %s", parts[1])
	}

	// Verificar versao
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil {
		return nil, nil, argon2Params{}, fmt.Errorf("invalid version format: %w", err)
	}
	if version != argon2.Version {
		return nil, nil, argon2Params{}, fmt.Errorf("unsupported version: %d", version)
	}

	// Parse dos parametros
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &params.memory, &params.iterations, &params.parallelism); err != nil {
		return nil, nil, argon2Params{}, fmt.Errorf("invalid params format: %w", err)
	}

	// Decodificar salt
	salt, err = base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return nil, nil, argon2Params{}, fmt.Errorf("invalid salt encoding: %w", err)
	}

	// Decodificar hash
	hash, err = base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil {
		return nil, nil, argon2Params{}, fmt.Errorf("invalid hash encoding: %w", err)
	}

	return salt, hash, params, nil
}

// ValidatePasswordStrength valida se a senha atende aos criterios de seguranca
func (p *PasswordService) ValidatePasswordStrength(password string) error {
	if len(password) < 8 {
		return fmt.Errorf("password must be at least 8 characters long")
	}

	if len(password) > 128 {
		return fmt.Errorf("password must be at most 128 characters long")
	}

	// Verificar se contem pelo menos um caractere de cada tipo
	var hasUpper, hasLower, hasDigit, hasSpecial bool

	for _, char := range password {
		switch {
		case char >= 'A' && char <= 'Z':
			hasUpper = true
		case char >= 'a' && char <= 'z':
			hasLower = true
		case char >= '0' && char <= '9':
			hasDigit = true
		case strings.ContainsRune("!@#$%^&*()_+-=[]{}|;:,.<>?", char):
			hasSpecial = true
		}
	}

	var missing []string
	if !hasUpper {
		missing = append(missing, "uppercase letter")
	}
	if !hasLower {
		missing = append(missing, "lowercase letter")
	}
	if !hasDigit {
		missing = append(missing, "digit")
	}
	if !hasSpecial {
		missing = append(missing, "special character")
	}

	if len(missing) > 0 {
		return fmt.Errorf("password must contain at least one: %s", strings.Join(missing, ", "))
	}

	// Verificar padroes comuns fracos
	commonPasswords := []string{
		"password", "123456", "123456789", "qwerty", "abc123",
		"password123", "admin", "letmein", "welcome", "monkey",
	}

	passwordLower := strings.ToLower(password)
	for _, common := range commonPasswords {
		if passwordLower == common {
			return fmt.Errorf("password is too common")
		}
	}

	return nil
}

// IsLegacyBcryptHash verifica se o hash eh do formato bcrypt antigo
func (p *PasswordService) IsLegacyBcryptHash(hash string) bool {
	return strings.HasPrefix(hash, "$2a$") || strings.HasPrefix(hash, "$2b$") || strings.HasPrefix(hash, "$2y$")
}

// IsCorruptedHash verifica se o hash esta corrompido (muito curto ou formato invalido)
func (p *PasswordService) IsCorruptedHash(hash string) bool {
	// Hash muito curto (bcrypt deveria ter ~60 chars, argon2id muito mais)
	if len(hash) < 50 {
		return true
	}
	
	// Nao eh bcrypt nem argon2id
	if !p.IsLegacyBcryptHash(hash) && !strings.HasPrefix(hash, "$argon2id$") {
		return true
	}
	
	return false
}