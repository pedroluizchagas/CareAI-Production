import React from 'react'
import { getPasswordStrength } from '../../../shared/validation/auth-schemas'
import { useTranslation } from '../../../shared/i18n/config'

interface PasswordStrengthIndicatorProps {
  password: string
  showRequirements?: boolean
  className?: string
}

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password,
  showRequirements = true,
  className = '',
}) => {
  const { t } = useTranslation()
  const strength = getPasswordStrength(password)

  // Cores para cada nivel de forca
  const colorClasses = {
    gray: 'bg-gray-300',
    red: 'bg-red-500',
    orange: 'bg-orange-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500',
  }

  // Verificar requisitos da senha
  const requirements = [
    {
      key: 'length',
      label: t('auth.password.requirements.length'),
      met: password.length >= 8,
    },
    {
      key: 'uppercase',
      label: t('auth.password.requirements.uppercase'),
      met: /[A-Z]/.test(password),
    },
    {
      key: 'lowercase',
      label: t('auth.password.requirements.lowercase'),
      met: /[a-z]/.test(password),
    },
    {
      key: 'number',
      label: t('auth.password.requirements.number'),
      met: /\d/.test(password),
    },
    {
      key: 'special',
      label: t('auth.password.requirements.special'),
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>?]/.test(password),
    },
  ]

  if (!password) {
    return null
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Barra de forca */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700">
            Forca da senha: {strength.label}
          </span>
          {strength.crackTime && (
            <span className="text-xs text-gray-500">
              Tempo para quebrar: {strength.crackTime}
            </span>
          )}
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              colorClasses[strength.color as keyof typeof colorClasses]
            }`}
            style={{ width: `${strength.width}%` }}
          />
        </div>
        
        {strength.feedback && (
          <p className="text-sm text-gray-600">{strength.feedback}</p>
        )}
      </div>

      {/* Lista de requisitos */}
      {showRequirements && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">
            {t('auth.password.requirements.title')}
          </h4>
          <ul className="space-y-1">
            {requirements.map((req) => (
              <li key={req.key} className="flex items-center text-sm">
                <div
                  className={`w-4 h-4 rounded-full mr-2 flex items-center justify-center ${
                    req.met
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {req.met ? (
                    <svg
                      className="w-3 h-3"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <div className="w-2 h-2 bg-gray-300 rounded-full" />
                  )}
                </div>
                <span
                  className={`${
                    req.met ? 'text-green-600' : 'text-gray-500'
                  }`}
                >
                  {req.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// Componente simplificado apenas com a barra
export const PasswordStrengthBar: React.FC<{
  password: string
  className?: string
}> = ({ password, className = '' }) => {
  const strength = getPasswordStrength(password)

  const colorClasses = {
    gray: 'bg-gray-300',
    red: 'bg-red-500',
    orange: 'bg-orange-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500',
  }

  if (!password) {
    return null
  }

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="w-full bg-gray-200 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${
            colorClasses[strength.color as keyof typeof colorClasses]
          }`}
          style={{ width: `${strength.width}%` }}
        />
      </div>
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-500">{strength.label}</span>
        {strength.score >= 3 && (
          <span className="text-xs text-green-600">✓ Segura</span>
        )}
      </div>
    </div>
  )
}
