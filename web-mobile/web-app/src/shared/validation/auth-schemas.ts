import { z } from 'zod'
import zxcvbn from 'zxcvbn'

// Schema para validacao de email
export const emailSchema = z
  .string()
  .min(1, 'Email e obrigatorio')
  .email('Digite um email valido')
  .max(255, 'Email muito longo')
  .transform((email) => email.toLowerCase().trim())

// Schema customizado para validacao de senha forte
export const passwordSchema = z
  .string()
  .min(8, 'Senha deve ter pelo menos 8 caracteres')
  .max(128, 'Senha muito longa (maximo 128 caracteres)')
  .refine(
    (password) => {
      // Usar zxcvbn para validar forca da senha
      const result = zxcvbn(password)
      return result.score >= 3 // Score de 0-4, queremos pelo menos 3
    },
    {
      message: 'Senha muito fraca. Use uma combinacao de letras maiusculas, minusculas, numeros e simbolos'
    }
  )

// Schema para nome
export const nameSchema = z
  .string()
  .min(2, 'Nome deve ter pelo menos 2 caracteres')
  .max(100, 'Nome muito longo')
  .regex(/^[a-zA-ZÀ-ÿ\s]+$/, 'Nome deve conter apenas letras e espacos')
  .transform((name) => name.trim())

// Schema para telefone (formato brasileiro)
export const phoneSchema = z
  .string()
  .optional()
  .refine(
    (phone) => {
      if (!phone || phone.trim() === '') return true
      
      // Remove caracteres nao numericos
      const cleanPhone = phone.replace(/\D/g, '')
      
      // Formato brasileiro: 11 digitos (com 9) ou 10 digitos (sem 9)
      return cleanPhone.length >= 10 && cleanPhone.length <= 11
    },
    {
      message: 'Telefone deve ter formato valido (ex: 11999887766)'
    }
  )
  .transform((phone) => {
    if (!phone || phone.trim() === '') return undefined
    return phone.replace(/\D/g, '') // Remove formatacao
  })

// Schema para locale
export const localeSchema = z
  .string()
  .optional()
  .default('pt-BR')
  .refine(
    (locale) => {
      const validLocales = ['pt-BR', 'en-US', 'es-ES']
      return validLocales.includes(locale)
    },
    {
      message: 'Locale nao suportado'
    }
  )

// Schema para timezone
export const timezoneSchema = z
  .string()
  .optional()
  .default('America/Sao_Paulo')
  .max(50, 'Timezone muito longo')

// Schema para registro de usuario
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    phone: phoneSchema,
    locale: localeSchema,
    timezone: timezoneSchema,
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: 'As senhas nao coincidem',
      path: ['confirmPassword'],
    }
  )

// Schema para login de usuario
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Senha e obrigatoria'),
})

// Schema para refresh token
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token e obrigatorio'),
})

// Schema para reset de senha
export const resetPasswordSchema = z.object({
  email: emailSchema,
})

// Schema para nova senha
export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
    token: z.string().min(1, 'Token e obrigatorio'),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: 'As senhas nao coincidem',
      path: ['confirmPassword'],
    }
  )

// Tipos TypeScript derivados dos schemas
export type RegisterData = z.infer<typeof registerSchema>
export type LoginData = z.infer<typeof loginSchema>
export type RefreshTokenData = z.infer<typeof refreshTokenSchema>
export type ResetPasswordData = z.infer<typeof resetPasswordSchema>
export type NewPasswordData = z.infer<typeof newPasswordSchema>

// Funcao auxiliar para validar forca da senha e retornar feedback
export const getPasswordStrength = (password: string) => {
  if (!password) {
    return {
      score: 0,
      feedback: 'Digite uma senha',
      color: 'gray',
      width: 0,
    }
  }

  const result = zxcvbn(password)
  
  const colors = ['red', 'red', 'orange', 'yellow', 'green']
  const labels = ['Muito fraca', 'Fraca', 'Regular', 'Boa', 'Excelente']
  const widths = [20, 40, 60, 80, 100]

  return {
    score: result.score,
    feedback: result.feedback.suggestions.join(' ') || labels[result.score],
    color: colors[result.score],
    width: widths[result.score],
    label: labels[result.score],
    crackTime: result.crack_times_display.offline_slow_hashing_1e4_per_second,
  }
}

// Funcao para validar email em tempo real
export const validateEmailAsync = async (email: string): Promise<boolean> => {
  try {
    emailSchema.parse(email)
    return true
  } catch {
    return false
  }
}

// Funcao para formatar telefone brasileiro
export const formatBrazilianPhone = (phone: string): string => {
  if (!phone) return ''
  
  const cleaned = phone.replace(/\D/g, '')
  
  if (cleaned.length === 11) {
    // Formato: (11) 99999-9999
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  } else if (cleaned.length === 10) {
    // Formato: (11) 9999-9999
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  
  return phone
}

// Funcao para limpar formatacao do telefone
export const cleanPhoneNumber = (phone: string): string => {
  return phone.replace(/\D/g, '')
}
