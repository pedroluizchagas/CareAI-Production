import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// Recursos de traducao
const resources = {
  'pt-BR': {
    translation: {
      // Autenticacao
      auth: {
        login: {
          title: 'Entrar na sua conta',
          subtitle: 'Bem-vindo de volta ao CareAI',
          email: 'Email',
          password: 'Senha',
          submit: 'Entrar',
          loading: 'Entrando...',
          forgotPassword: 'Esqueceu sua senha?',
          noAccount: 'Nao tem uma conta?',
          signUp: 'Cadastre-se aqui',
          rememberMe: 'Lembrar de mim',
        },
        register: {
          title: 'Criar sua conta',
          subtitle: 'Junte-se ao CareAI hoje',
          name: 'Nome completo',
          email: 'Email',
          password: 'Senha',
          confirmPassword: 'Confirmar senha',
          phone: 'Telefone (opcional)',
          submit: 'Criar conta',
          loading: 'Criando conta...',
          hasAccount: 'Ja tem uma conta?',
          signIn: 'Entre aqui',
          terms: 'Ao criar uma conta, voce concorda com nossos',
          termsLink: 'Termos de Servico',
          privacy: 'Politica de Privacidade',
        },
        validation: {
          required: 'Este campo e obrigatorio',
          emailInvalid: 'Digite um email valido',
          passwordTooShort: 'Senha deve ter pelo menos 8 caracteres',
          passwordTooWeak: 'Senha muito fraca',
          passwordsNoMatch: 'As senhas nao coincidem',
          nameInvalid: 'Nome deve conter apenas letras',
          phoneInvalid: 'Telefone deve ter formato valido',
        },
        errors: {
          invalidCredentials: 'Email ou senha incorretos',
          emailExists: 'Este email ja esta em uso',
          userNotFound: 'Usuario nao encontrado',
          networkError: 'Erro de conexao. Tente novamente.',
          serverError: 'Erro interno. Tente novamente mais tarde.',
          rateLimited: 'Muitas tentativas. Aguarde antes de tentar novamente.',
          sessionExpired: 'Sessao expirada. Faca login novamente.',
          invalidToken: 'Token invalido ou expirado',
        },
        success: {
          registered: 'Conta criada com sucesso!',
          loggedIn: 'Login realizado com sucesso!',
          loggedOut: 'Logout realizado com sucesso!',
          passwordReset: 'Email de recuperacao enviado!',
          passwordChanged: 'Senha alterada com sucesso!',
        },
        password: {
          strength: {
            veryWeak: 'Muito fraca',
            weak: 'Fraca',
            fair: 'Regular',
            good: 'Boa',
            strong: 'Excelente',
          },
          requirements: {
            title: 'Sua senha deve ter:',
            length: 'Pelo menos 8 caracteres',
            uppercase: 'Uma letra maiuscula',
            lowercase: 'Uma letra minuscula',
            number: 'Um numero',
            special: 'Um caractere especial',
          },
        },
      },
      
      // Comum
      common: {
        loading: 'Carregando...',
        error: 'Erro',
        success: 'Sucesso',
        cancel: 'Cancelar',
        confirm: 'Confirmar',
        save: 'Salvar',
        delete: 'Excluir',
        edit: 'Editar',
        close: 'Fechar',
        back: 'Voltar',
        next: 'Proximo',
        previous: 'Anterior',
        retry: 'Tentar novamente',
        optional: 'opcional',
      },
      
      // Navegacao
      navigation: {
        dashboard: 'Dashboard',
        tasks: 'Tarefas',
        notes: 'Notas',
        goals: 'Metas',
        calendar: 'Calendario',
        finance: 'Financas',
        chat: 'Chat',
        settings: 'Configuracoes',
        profile: 'Perfil',
        logout: 'Sair',
      },
    },
  },
  
  'en-US': {
    translation: {
      // Authentication
      auth: {
        login: {
          title: 'Sign in to your account',
          subtitle: 'Welcome back to CareAI',
          email: 'Email',
          password: 'Password',
          submit: 'Sign In',
          loading: 'Signing in...',
          forgotPassword: 'Forgot your password?',
          noAccount: "Don't have an account?",
          signUp: 'Sign up here',
          rememberMe: 'Remember me',
        },
        register: {
          title: 'Create your account',
          subtitle: 'Join CareAI today',
          name: 'Full name',
          email: 'Email',
          password: 'Password',
          confirmPassword: 'Confirm password',
          phone: 'Phone (optional)',
          submit: 'Create account',
          loading: 'Creating account...',
          hasAccount: 'Already have an account?',
          signIn: 'Sign in here',
          terms: 'By creating an account, you agree to our',
          termsLink: 'Terms of Service',
          privacy: 'Privacy Policy',
        },
        validation: {
          required: 'This field is required',
          emailInvalid: 'Please enter a valid email',
          passwordTooShort: 'Password must be at least 8 characters',
          passwordTooWeak: 'Password is too weak',
          passwordsNoMatch: 'Passwords do not match',
          nameInvalid: 'Name must contain only letters',
          phoneInvalid: 'Phone must have valid format',
        },
        errors: {
          invalidCredentials: 'Invalid email or password',
          emailExists: 'This email is already in use',
          userNotFound: 'User not found',
          networkError: 'Connection error. Please try again.',
          serverError: 'Internal error. Please try again later.',
          rateLimited: 'Too many attempts. Please wait before trying again.',
          sessionExpired: 'Session expired. Please sign in again.',
          invalidToken: 'Invalid or expired token',
        },
        success: {
          registered: 'Account created successfully!',
          loggedIn: 'Signed in successfully!',
          loggedOut: 'Signed out successfully!',
          passwordReset: 'Recovery email sent!',
          passwordChanged: 'Password changed successfully!',
        },
        password: {
          strength: {
            veryWeak: 'Very weak',
            weak: 'Weak',
            fair: 'Fair',
            good: 'Good',
            strong: 'Strong',
          },
          requirements: {
            title: 'Your password must have:',
            length: 'At least 8 characters',
            uppercase: 'One uppercase letter',
            lowercase: 'One lowercase letter',
            number: 'One number',
            special: 'One special character',
          },
        },
      },
      
      // Common
      common: {
        loading: 'Loading...',
        error: 'Error',
        success: 'Success',
        cancel: 'Cancel',
        confirm: 'Confirm',
        save: 'Save',
        delete: 'Delete',
        edit: 'Edit',
        close: 'Close',
        back: 'Back',
        next: 'Next',
        previous: 'Previous',
        retry: 'Retry',
        optional: 'optional',
      },
      
      // Navigation
      navigation: {
        dashboard: 'Dashboard',
        tasks: 'Tasks',
        notes: 'Notes',
        goals: 'Goals',
        calendar: 'Calendar',
        finance: 'Finance',
        chat: 'Chat',
        settings: 'Settings',
        profile: 'Profile',
        logout: 'Sign Out',
      },
    },
  },
}

// Configuracao do i18next
i18n
  .use(initReactI18next) // Passa o i18n para react-i18next
  .init({
    resources,
    lng: 'pt-BR', // Idioma padrao
    fallbackLng: 'pt-BR', // Fallback se traducao nao existir
    
    interpolation: {
      escapeValue: false, // React ja faz escape
    },
    
    // Configuracoes de desenvolvimento
    debug: process.env.NODE_ENV === 'development',
    
    // Configuracoes de namespace
    defaultNS: 'translation',
    
    // Configuracoes de deteccao
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  })

export default i18n

// Hook personalizado para traducoes
export const useTranslation = () => {
  const { t, i18n: i18nInstance } = require('react-i18next').useTranslation()
  
  return {
    t,
    changeLanguage: i18nInstance.changeLanguage,
    language: i18nInstance.language,
    languages: i18nInstance.languages,
  }
}

// Funcao para obter traducoes sem hook (para uso em utils)
export const getTranslation = (key: string, options?: any) => {
  return i18n.t(key, options)
}

// Funcao para mudar idioma
export const changeLanguage = (lng: string) => {
  return i18n.changeLanguage(lng)
}

// Funcoes auxiliares para formatacao de data/hora por locale
export const formatDate = (date: Date, locale?: string) => {
  return new Intl.DateTimeFormat(locale || i18n.language).format(date)
}

export const formatTime = (date: Date, locale?: string) => {
  return new Intl.DateTimeFormat(locale || i18n.language, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export const formatDateTime = (date: Date, locale?: string) => {
  return new Intl.DateTimeFormat(locale || i18n.language, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
