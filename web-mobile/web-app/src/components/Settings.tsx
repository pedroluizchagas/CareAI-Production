'use client'

import { useState, useEffect } from 'react'
import {
  CogIcon,
  BellIcon,
  ShieldCheckIcon,
  PaintBrushIcon,
  DevicePhoneMobileIcon,
  SunIcon,
  MoonIcon,
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'

interface Settings {
  notifications: {
    tasks: boolean
    events: boolean
    goals: boolean
    finances: boolean
    email: boolean
    push: boolean
  }
  appearance: {
    theme: 'dark' | 'light' | 'auto'
    language: 'pt-BR' | 'en-US' | 'es-ES'
    compactMode: boolean
    animationsEnabled: boolean
  }
  privacy: {
    profileVisible: boolean
    dataSharing: boolean
    analytics: boolean
  }
  general: {
    autoSave: boolean
    backupEnabled: boolean
    currency: 'BRL' | 'USD' | 'EUR'
    dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'
    timeFormat: '24h' | '12h'
  }
}

export default function Settings() {
  const [settings, setSettings] = useState<Settings>({
    notifications: {
      tasks: true,
      events: true,
      goals: true,
      finances: false,
      email: true,
      push: true,
    },
    appearance: {
      theme: 'dark',
      language: 'pt-BR',
      compactMode: false,
      animationsEnabled: true,
    },
    privacy: {
      profileVisible: true,
      dataSharing: false,
      analytics: true,
    },
    general: {
      autoSave: true,
      backupEnabled: true,
      currency: 'BRL',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '24h',
    },
  })

  const [isLoading, setIsLoading] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [activeTab, setActiveTab] = useState<
    'notifications' | 'appearance' | 'privacy' | 'general'
  >('notifications')

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setIsLoading(true)
    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/settings?userId=user_1')
      // if (response.ok) {
      //   const data = await response.json()
      //   setSettings(data.settings || settings)
      // }
      // Por enquanto, usar configurações padrão
    } catch (error) {
      console.error('Erro ao carregar configurações:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const saveSettings = async () => {
    setIsLoading(true)
    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/settings', {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     settings,
      //     userId: 'user_1',
      //   }),
      // })

      // Simular sucesso
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 3000)
    } catch (error) {
      console.error('Erro ao salvar configurações:', error)
      alert('Erro ao salvar configurações')
    } finally {
      setIsLoading(false)
    }
  }

  const updateSetting = (section: keyof Settings, key: string, value: any) => {
    setSettings((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }))
  }

  const resetToDefaults = () => {
    if (confirm('Tem certeza que deseja restaurar as configurações padrão?')) {
      setSettings({
        notifications: {
          tasks: true,
          events: true,
          goals: true,
          finances: false,
          email: true,
          push: true,
        },
        appearance: {
          theme: 'dark',
          language: 'pt-BR',
          compactMode: false,
          animationsEnabled: true,
        },
        privacy: {
          profileVisible: true,
          dataSharing: false,
          analytics: true,
        },
        general: {
          autoSave: true,
          backupEnabled: true,
          currency: 'BRL',
          dateFormat: 'DD/MM/YYYY',
          timeFormat: '24h',
        },
      })
    }
  }

  const tabs = [
    { id: 'notifications', label: 'Notificações', icon: BellIcon },
    { id: 'appearance', label: 'Aparência', icon: PaintBrushIcon },
    { id: 'privacy', label: 'Privacidade', icon: ShieldCheckIcon },
    { id: 'general', label: 'Geral', icon: CogIcon },
  ]

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded-lg w-64"></div>
          <div className="h-96 bg-white/10 rounded-2xl"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <CogIcon className="w-8 h-8 text-blue-400" />
            Configurações
          </h1>
          <p className="text-white/70 mt-1">
            Personalize sua experiência no CareAI
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={resetToDefaults} className="btn-secondary">
            <XMarkIcon className="w-5 h-5 mr-2" />
            Restaurar Padrão
          </button>
          <button
            onClick={saveSettings}
            disabled={isLoading}
            className="btn-primary"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Salvando...
              </>
            ) : (
              <>
                <CheckIcon className="w-5 h-5 mr-2" />
                Salvar
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success Message */}
      {showSuccessMessage && (
        <div className="glass-card p-4 rounded-2xl bg-green-500/20 border border-green-500/30">
          <div className="flex items-center gap-3">
            <CheckIcon className="w-5 h-5 text-green-400" />
            <span className="text-green-300">
              Configurações salvas com sucesso!
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Tabs */}
        <div className="lg:col-span-1">
          <div className="glass-card p-4 rounded-2xl">
            <nav className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          <div className="glass-card p-6 rounded-2xl">
            {/* Notifications */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                    <BellIcon className="w-6 h-6 text-blue-400" />
                    Notificações
                  </h2>
                  <p className="text-white/70 mb-6">
                    Configure quais notificações você deseja receber
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Tarefas</h3>
                      <p className="text-white/70 text-sm">
                        Notificações sobre suas tarefas
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.tasks}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'tasks',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Eventos</h3>
                      <p className="text-white/70 text-sm">
                        Lembretes de eventos e compromissos
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.events}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'events',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Metas</h3>
                      <p className="text-white/70 text-sm">
                        Atualizações sobre o progresso das suas metas
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.goals}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'goals',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Finanças</h3>
                      <p className="text-white/70 text-sm">
                        Relatórios e alertas financeiros
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.finances}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'finances',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <hr className="border-white/10" />

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">E-mail</h3>
                      <p className="text-white/70 text-sm">
                        Receber notificações por e-mail
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.email}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'email',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Push</h3>
                      <p className="text-white/70 text-sm">
                        Notificações push no navegador
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.push}
                        onChange={(e) =>
                          updateSetting(
                            'notifications',
                            'push',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Appearance */}
            {activeTab === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                    <PaintBrushIcon className="w-6 h-6 text-blue-400" />
                    Aparência
                  </h2>
                  <p className="text-white/70 mb-6">
                    Personalize a aparência da aplicação
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-white/5 rounded-xl">
                    <h3 className="text-white font-medium mb-3">Tema</h3>
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        onClick={() =>
                          updateSetting('appearance', 'theme', 'dark')
                        }
                        className={`p-3 rounded-xl border-2 transition-all ${
                          settings.appearance.theme === 'dark'
                            ? 'border-blue-500 bg-blue-500/20'
                            : 'border-white/20 hover:border-blue-500/50'
                        }`}
                      >
                        <MoonIcon className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                        <p className="text-white text-sm">Escuro</p>
                      </button>

                      <button
                        onClick={() =>
                          updateSetting('appearance', 'theme', 'light')
                        }
                        className={`p-3 rounded-xl border-2 transition-all ${
                          settings.appearance.theme === 'light'
                            ? 'border-blue-500 bg-blue-500/20'
                            : 'border-white/20 hover:border-blue-500/50'
                        }`}
                      >
                        <SunIcon className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
                        <p className="text-white text-sm">Claro</p>
                      </button>

                      <button
                        onClick={() =>
                          updateSetting('appearance', 'theme', 'auto')
                        }
                        className={`p-3 rounded-xl border-2 transition-all ${
                          settings.appearance.theme === 'auto'
                            ? 'border-blue-500 bg-blue-500/20'
                            : 'border-white/20 hover:border-blue-500/50'
                        }`}
                      >
                        <DevicePhoneMobileIcon className="w-6 h-6 text-green-400 mx-auto mb-2" />
                        <p className="text-white text-sm">Auto</p>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-xl">
                    <h3 className="text-white font-medium mb-3">Idioma</h3>
                    <select
                      value={settings.appearance.language}
                      onChange={(e) =>
                        updateSetting('appearance', 'language', e.target.value)
                      }
                      className="input-dark w-full"
                    >
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="en-US">English (US)</option>
                      <option value="es-ES">Español (España)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Modo Compacto</h3>
                      <p className="text-white/70 text-sm">
                        Interface mais compacta
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.appearance.compactMode}
                        onChange={(e) =>
                          updateSetting(
                            'appearance',
                            'compactMode',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Animações</h3>
                      <p className="text-white/70 text-sm">
                        Ativar animações e transições
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.appearance.animationsEnabled}
                        onChange={(e) =>
                          updateSetting(
                            'appearance',
                            'animationsEnabled',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                    <ShieldCheckIcon className="w-6 h-6 text-blue-400" />
                    Privacidade
                  </h2>
                  <p className="text-white/70 mb-6">
                    Controle suas configurações de privacidade
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Perfil Visível</h3>
                      <p className="text-white/70 text-sm">
                        Permitir que outros vejam seu perfil
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.profileVisible}
                        onChange={(e) =>
                          updateSetting(
                            'privacy',
                            'profileVisible',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">
                        Compartilhamento de Dados
                      </h3>
                      <p className="text-white/70 text-sm">
                        Permitir compartilhamento para melhorar o serviço
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.dataSharing}
                        onChange={(e) =>
                          updateSetting(
                            'privacy',
                            'dataSharing',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Analytics</h3>
                      <p className="text-white/70 text-sm">
                        Enviar dados de uso para análise
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.analytics}
                        onChange={(e) =>
                          updateSetting(
                            'privacy',
                            'analytics',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* General */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                    <CogIcon className="w-6 h-6 text-blue-400" />
                    Geral
                  </h2>
                  <p className="text-white/70 mb-6">
                    Configurações gerais do sistema
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">Auto Salvar</h3>
                      <p className="text-white/70 text-sm">
                        Salvar automaticamente as alterações
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.general.autoSave}
                        onChange={(e) =>
                          updateSetting('general', 'autoSave', e.target.checked)
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <h3 className="text-white font-medium">
                        Backup Automático
                      </h3>
                      <p className="text-white/70 text-sm">
                        Criar backups automáticos dos dados
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.general.backupEnabled}
                        onChange={(e) =>
                          updateSetting(
                            'general',
                            'backupEnabled',
                            e.target.checked
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="p-4 bg-white/5 rounded-xl">
                    <h3 className="text-white font-medium mb-3">Moeda</h3>
                    <select
                      value={settings.general.currency}
                      onChange={(e) =>
                        updateSetting('general', 'currency', e.target.value)
                      }
                      className="input-dark w-full"
                    >
                      <option value="BRL">Real Brasileiro (R$)</option>
                      <option value="USD">Dólar Americano ($)</option>
                      <option value="EUR">Euro (€)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 rounded-xl">
                      <h3 className="text-white font-medium mb-3">
                        Formato de Data
                      </h3>
                      <select
                        value={settings.general.dateFormat}
                        onChange={(e) =>
                          updateSetting('general', 'dateFormat', e.target.value)
                        }
                        className="input-dark w-full"
                      >
                        <option value="DD/MM/YYYY">DD/MM/AAAA</option>
                        <option value="MM/DD/YYYY">MM/DD/AAAA</option>
                        <option value="YYYY-MM-DD">AAAA-MM-DD</option>
                      </select>
                    </div>

                    <div className="p-4 bg-white/5 rounded-xl">
                      <h3 className="text-white font-medium mb-3">
                        Formato de Hora
                      </h3>
                      <select
                        value={settings.general.timeFormat}
                        onChange={(e) =>
                          updateSetting('general', 'timeFormat', e.target.value)
                        }
                        className="input-dark w-full"
                      >
                        <option value="24h">24 horas</option>
                        <option value="12h">12 horas (AM/PM)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
