'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CogIcon,
  BellIcon,
  PaintBrushIcon,
  ShieldCheckIcon,
  UserIcon,
  DevicePhoneMobileIcon,
  SunIcon,
  MoonIcon,
  SparklesIcon,
  BoltIcon,
  ComputerDesktopIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'

interface SettingSection {
  id: string
  title: string
  description: string
  icon: any
  color: 'cosmic' | 'aurora' | 'sunset' | 'ocean' | 'neon'
}

export default function SettingsPage() {
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('dark')
  const [notifications, setNotifications] = useState({
    tasks: true,
    events: true,
    goals: false,
    finance: true,
    system: true,
  })

  const settingSections: SettingSection[] = [
    {
      id: 'appearance',
      title: 'Aparência',
      description: 'Personalize tema e visual do app',
      icon: PaintBrushIcon,
      color: 'cosmic',
    },
    {
      id: 'notifications',
      title: 'Notificações',
      description: 'Configure alertas e lembretes',
      icon: BellIcon,
      color: 'aurora',
    },
    {
      id: 'privacy',
      title: 'Privacidade',
      description: 'Controle de dados e segurança',
      icon: ShieldCheckIcon,
      color: 'sunset',
    },
    {
      id: 'account',
      title: 'Conta',
      description: 'Informações pessoais e perfil',
      icon: UserIcon,
      color: 'ocean',
    },
    {
      id: 'device',
      title: 'Dispositivo',
      description: 'Configurações do sistema',
      icon: DevicePhoneMobileIcon,
      color: 'neon',
    },
  ]

  const getSectionColors = (color: SettingSection['color']) => {
    const colors = {
      cosmic: {
        bg: 'bg-gradient-to-br from-purple-500/10 to-indigo-500/10',
        border: 'border-purple-500/30',
        text: 'text-purple-400',
        button: 'bg-purple-500/20 hover:bg-purple-500/30',
      },
      aurora: {
        bg: 'bg-gradient-to-br from-emerald-500/10 to-teal-500/10',
        border: 'border-emerald-500/30',
        text: 'text-emerald-400',
        button: 'bg-emerald-500/20 hover:bg-emerald-500/30',
      },
      sunset: {
        bg: 'bg-gradient-to-br from-orange-500/10 to-red-500/10',
        border: 'border-orange-500/30',
        text: 'text-orange-400',
        button: 'bg-orange-500/20 hover:bg-orange-500/30',
      },
      ocean: {
        bg: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
        border: 'border-blue-500/30',
        text: 'text-blue-400',
        button: 'bg-blue-500/20 hover:bg-blue-500/30',
      },
      neon: {
        bg: 'bg-gradient-to-br from-cyan-500/10 to-pink-500/10',
        border: 'border-cyan-500/30',
        text: 'text-cyan-400',
        button: 'bg-cyan-500/20 hover:bg-cyan-500/30',
      },
    }
    return colors[color]
  }

  return (
    <AppLayout>
      <div className="page-container py-8 space-y-8">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <CogIcon className="w-8 h-8 text-purple-400 animate-pulse" />
              <Text
                variant="display-small"
                color="gradient-cosmic"
                className="font-bold"
              >
                Configurações
              </Text>
              <SparklesIcon className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>

            <motion.div
              className="glass-effect-strong rounded-3xl p-6 mx-auto max-w-3xl"
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Text
                variant="heading-4"
                color="gradient-aurora"
                className="mb-2"
              >
                Personalize sua experiência
              </Text>
              <Text
                variant="body-large"
                color="secondary"
                className="opacity-80"
              >
                Configure o app do seu jeito para máxima produtividade
              </Text>
            </motion.div>
          </div>
        </motion.div>

        {/* Theme Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <div className="flex items-center space-x-2">
            <PaintBrushIcon className="w-5 h-5 text-purple-400" />
            <Text variant="heading-4" color="primary" className="font-semibold">
              Tema & Aparência
            </Text>
          </div>

          <div className="glass-effect rounded-2xl p-6 border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-indigo-500/10">
            <Text
              variant="label-large"
              color="primary"
              className="mb-4 font-semibold"
            >
              Modo de Cor
            </Text>

            <div className="grid grid-cols-3 gap-4">
              {[
                { id: 'light', name: 'Claro', icon: SunIcon },
                { id: 'dark', name: 'Escuro', icon: MoonIcon },
                { id: 'auto', name: 'Automático', icon: ComputerDesktopIcon },
              ].map((option) => (
                <motion.button
                  key={option.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setTheme(option.id as typeof theme)}
                  className={cn(
                    'p-4 rounded-xl border transition-all duration-300 text-center',
                    theme === option.id
                      ? 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                      : 'bg-dark-200/50 border-dark-300/50 text-dark-400 hover:border-dark-300'
                  )}
                >
                  <option.icon className="w-6 h-6 mx-auto mb-2" />
                  <Text
                    variant="body-small"
                    color={theme === option.id ? 'primary' : 'secondary'}
                  >
                    {option.name}
                  </Text>
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Notifications Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <div className="flex items-center space-x-2">
            <BellIcon className="w-5 h-5 text-emerald-400" />
            <Text variant="heading-4" color="primary" className="font-semibold">
              Notificações
            </Text>
          </div>

          <div className="glass-effect rounded-2xl p-6 border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/10">
            <div className="space-y-4">
              {Object.entries(notifications).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <Text
                      variant="label-medium"
                      color="primary"
                      className="font-semibold"
                    >
                      {key === 'tasks'
                        ? 'Tarefas'
                        : key === 'events'
                          ? 'Eventos'
                          : key === 'goals'
                            ? 'Metas'
                            : key === 'finance'
                              ? 'Finanças'
                              : 'Sistema'}
                    </Text>
                    <Text
                      variant="body-small"
                      color="secondary"
                      className="mt-1"
                    >
                      Receber notificações sobre{' '}
                      {key === 'tasks'
                        ? 'prazos e lembretes'
                        : key === 'events'
                          ? 'compromissos agendados'
                          : key === 'goals'
                            ? 'progresso e marcos'
                            : key === 'finance'
                              ? 'orçamentos e gastos'
                              : 'atualizações do app'}
                    </Text>
                  </div>

                  <button
                    onClick={() =>
                      setNotifications((prev) => ({ ...prev, [key]: !value }))
                    }
                    className={cn(
                      'relative w-12 h-6 rounded-full transition-all duration-300',
                      value ? 'bg-emerald-500' : 'bg-dark-300'
                    )}
                  >
                    <div
                      className={cn(
                        'absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all duration-300',
                        value ? 'left-6' : 'left-0.5'
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Setting Sections Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <div className="flex items-center space-x-2">
            <BoltIcon className="w-5 h-5 text-blue-400" />
            <Text variant="heading-4" color="primary" className="font-semibold">
              Configurações Avançadas
            </Text>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {settingSections.slice(2).map((section, index) => {
              const colors = getSectionColors(section.color)

              return (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  className={cn(
                    'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300 cursor-pointer group',
                    colors.bg,
                    colors.border
                  )}
                >
                  <div className="flex items-start space-x-4">
                    <div
                      className={cn(
                        'p-3 rounded-xl',
                        colors.button,
                        'transition-colors duration-300'
                      )}
                    >
                      <section.icon className={cn('w-6 h-6', colors.text)} />
                    </div>

                    <div className="flex-1">
                      <Text
                        variant="heading-5"
                        color="primary"
                        className="mb-2 font-semibold"
                      >
                        {section.title}
                      </Text>
                      <Text variant="body-small" color="secondary">
                        {section.description}
                      </Text>

                      <div className="mt-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-purple-400 hover:text-purple-300"
                        >
                          Configurar →
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>

        {/* App Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-effect rounded-2xl p-6 border border-white/10 text-center"
        >
          <Text
            variant="heading-5"
            color="primary"
            className="mb-2 font-semibold"
          >
            Zeni - Produtividade IA
          </Text>
          <Text variant="body-small" color="secondary" className="mb-4">
            Versão 2.0.0 • BigTech Design System
          </Text>
          <div className="flex items-center justify-center space-x-4">
            <Button variant="ghost" size="sm">
              Sobre o App
            </Button>
            <Button variant="ghost" size="sm">
              Suporte
            </Button>
            <Button variant="ghost" size="sm">
              Feedback
            </Button>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  )
}
