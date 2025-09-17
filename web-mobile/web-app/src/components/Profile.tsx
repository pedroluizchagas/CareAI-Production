'use client'

import { useState, useEffect } from 'react'
import { formatDate, calculateAge } from '@/lib/utils'
import {
  UserIcon,
  PencilIcon,
  CameraIcon,
  CheckIcon,
  XMarkIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  BriefcaseIcon,
  GlobeAltIcon,
  ShieldCheckIcon,
  StarIcon,
  TrophyIcon,
  ChartBarIcon,
  FireIcon,
} from '@heroicons/react/24/outline'

interface UserProfile {
  id: string
  name: string
  email: string
  phone: string
  birthDate: string
  location: string
  occupation: string
  bio: string
  website: string
  avatar: string
  joinedAt: string
  lastActiveAt: string
}

interface UserStats {
  tasksCompleted: number
  notesCreated: number
  goalsAchieved: number
  daysActive: number
  currentStreak: number
  productivityScore: number
}

export default function Profile() {
  const [profile, setProfile] = useState<UserProfile>({
    id: 'user_1',
    name: '',
    email: '',
    phone: '',
    birthDate: '',
    location: '',
    occupation: '',
    bio: '',
    website: '',
    avatar: '',
    joinedAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
  })

  const [stats, setStats] = useState<UserStats>({
    tasksCompleted: 0,
    notesCreated: 0,
    goalsAchieved: 0,
    daysActive: 0,
    currentStreak: 0,
    productivityScore: 0,
  })

  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [editData, setEditData] =
    useState<Omit<UserProfile, 'id' | 'joinedAt' | 'lastActiveAt'>>(profile)

  useEffect(() => {
    loadProfile()
    loadStats()
  }, [])

  const loadProfile = async () => {
    setIsLoading(true)
    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/profile?userId=user_1')
      // if (response.ok) {
      //   const data = await response.json()
      //   setProfile(data.profile)
      //   setEditData(data.profile)
      // }

      // Por enquanto, perfil vazio para ser preenchido
      setProfile(profile)
      setEditData(profile)
    } catch (error) {
      console.error('Erro ao carregar perfil:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/profile/stats?userId=user_1')
      // if (response.ok) {
      //   const data = await response.json()
      //   setStats(data.stats)
      // }

      // Por enquanto, stats vazias
      setStats(stats)
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error)
    }
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/profile', {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     profile: editData,
      //     userId: 'user_1',
      //   }),
      // })

      // Simular sucesso
      setProfile({ ...profile, ...editData })
      setIsEditing(false)
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 3000)
    } catch (error) {
      console.error('Erro ao salvar perfil:', error)
      alert('Erro ao salvar perfil')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setEditData(profile)
    setIsEditing(false)
  }

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Aqui seria integrado o upload de imagem
      // Por enquanto, apenas simular
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setEditData((prev) => ({ ...prev, avatar: result }))
      }
      reader.readAsDataURL(file)
    }
  }

  const achievements = [
    {
      id: 1,
      title: 'Primeiro Passo',
      description: 'Complete sua primeira tarefa',
      icon: StarIcon,
      earned: stats.tasksCompleted > 0,
      progress: Math.min(stats.tasksCompleted, 1),
      total: 1,
    },
    {
      id: 2,
      title: 'Produtivo',
      description: 'Complete 10 tarefas',
      icon: TrophyIcon,
      earned: stats.tasksCompleted >= 10,
      progress: Math.min(stats.tasksCompleted, 10),
      total: 10,
    },
    {
      id: 3,
      title: 'Organizador',
      description: 'Crie 5 notas',
      icon: UserIcon,
      earned: stats.notesCreated >= 5,
      progress: Math.min(stats.notesCreated, 5),
      total: 5,
    },
    {
      id: 4,
      title: 'Persistente',
      description: 'Mantenha uma sequência de 7 dias',
      icon: FireIcon,
      earned: stats.currentStreak >= 7,
      progress: Math.min(stats.currentStreak, 7),
      total: 7,
    },
  ]

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded-lg w-64"></div>
          <div className="h-64 bg-white/10 rounded-2xl"></div>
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
            <UserIcon className="w-8 h-8 text-blue-400" />
            Perfil
          </h1>
          <p className="text-white/70 mt-1">
            Gerencie suas informações pessoais
          </p>
        </div>

        {!isEditing ? (
          <button onClick={() => setIsEditing(true)} className="btn-primary">
            <PencilIcon className="w-5 h-5 mr-2" />
            Editar Perfil
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button onClick={handleCancel} className="btn-secondary">
              <XMarkIcon className="w-5 h-5 mr-2" />
              Cancelar
            </button>
            <button
              onClick={handleSave}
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
        )}
      </div>

      {/* Success Message */}
      {showSuccessMessage && (
        <div className="glass-card p-4 rounded-2xl bg-green-500/20 border border-green-500/30">
          <div className="flex items-center gap-3">
            <CheckIcon className="w-5 h-5 text-green-400" />
            <span className="text-green-300">
              Perfil atualizado com sucesso!
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Avatar */}
              <div className="flex-shrink-0">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full bg-gradient-accent flex items-center justify-center">
                    {(isEditing ? editData.avatar : profile.avatar) ? (
                      <img
                        src={isEditing ? editData.avatar : profile.avatar}
                        alt="Avatar"
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <UserIcon className="w-16 h-16 text-white" />
                    )}
                  </div>

                  {isEditing && (
                    <label className="absolute bottom-0 right-0 w-10 h-10 bg-blue-500 hover:bg-blue-600 rounded-full flex items-center justify-center cursor-pointer transition-colors">
                      <CameraIcon className="w-5 h-5 text-white" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Basic Info */}
              <div className="flex-1 space-y-4">
                {isEditing ? (
                  <>
                    <div>
                      <label className="block text-white/70 text-sm font-medium mb-2">
                        Nome Completo
                      </label>
                      <input
                        type="text"
                        value={editData.name}
                        onChange={(e) =>
                          setEditData((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        className="input-dark w-full"
                        placeholder="Seu nome completo"
                      />
                    </div>

                    <div>
                      <label className="block text-white/70 text-sm font-medium mb-2">
                        E-mail
                      </label>
                      <input
                        type="email"
                        value={editData.email}
                        onChange={(e) =>
                          setEditData((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                        className="input-dark w-full"
                        placeholder="seu@email.com"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-white/70 text-sm font-medium mb-2">
                          Telefone
                        </label>
                        <input
                          type="tel"
                          value={editData.phone}
                          onChange={(e) =>
                            setEditData((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                          className="input-dark w-full"
                          placeholder="(11) 99999-9999"
                        />
                      </div>

                      <div>
                        <label className="block text-white/70 text-sm font-medium mb-2">
                          Data de Nascimento
                        </label>
                        <input
                          type="date"
                          value={editData.birthDate}
                          onChange={(e) =>
                            setEditData((prev) => ({
                              ...prev,
                              birthDate: e.target.value,
                            }))
                          }
                          className="input-dark w-full"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {profile.name || 'Nome não informado'}
                      </h2>
                      <p className="text-white/70">
                        {profile.occupation || 'Profissão não informada'}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {profile.email && (
                        <div className="flex items-center gap-2 text-white/70">
                          <EnvelopeIcon className="w-4 h-4" />
                          <span>{profile.email}</span>
                        </div>
                      )}

                      {profile.phone && (
                        <div className="flex items-center gap-2 text-white/70">
                          <PhoneIcon className="w-4 h-4" />
                          <span>{profile.phone}</span>
                        </div>
                      )}

                      {profile.location && (
                        <div className="flex items-center gap-2 text-white/70">
                          <MapPinIcon className="w-4 h-4" />
                          <span>{profile.location}</span>
                        </div>
                      )}

                      {profile.birthDate && (
                        <div className="flex items-center gap-2 text-white/70">
                          <CalendarIcon className="w-4 h-4" />
                          <span>
                            {formatDate(new Date(profile.birthDate))}(
                            {calculateAge(new Date(profile.birthDate))} anos)
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Additional Fields */}
            <div className="mt-6 space-y-4">
              {isEditing ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white/70 text-sm font-medium mb-2">
                        Localização
                      </label>
                      <input
                        type="text"
                        value={editData.location}
                        onChange={(e) =>
                          setEditData((prev) => ({
                            ...prev,
                            location: e.target.value,
                          }))
                        }
                        className="input-dark w-full"
                        placeholder="Cidade, Estado"
                      />
                    </div>

                    <div>
                      <label className="block text-white/70 text-sm font-medium mb-2">
                        Profissão
                      </label>
                      <input
                        type="text"
                        value={editData.occupation}
                        onChange={(e) =>
                          setEditData((prev) => ({
                            ...prev,
                            occupation: e.target.value,
                          }))
                        }
                        className="input-dark w-full"
                        placeholder="Sua profissão"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
                      Website
                    </label>
                    <input
                      type="url"
                      value={editData.website}
                      onChange={(e) =>
                        setEditData((prev) => ({
                          ...prev,
                          website: e.target.value,
                        }))
                      }
                      className="input-dark w-full"
                      placeholder="https://seusite.com"
                    />
                  </div>

                  <div>
                    <label className="block text-white/70 text-sm font-medium mb-2">
                      Biografia
                    </label>
                    <textarea
                      value={editData.bio}
                      onChange={(e) =>
                        setEditData((prev) => ({
                          ...prev,
                          bio: e.target.value,
                        }))
                      }
                      className="input-dark w-full h-24 resize-none"
                      placeholder="Conte um pouco sobre você..."
                    />
                  </div>
                </>
              ) : (
                <>
                  {profile.bio && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-2">
                        Sobre
                      </h3>
                      <p className="text-white/70">{profile.bio}</p>
                    </div>
                  )}

                  {profile.website && (
                    <div className="flex items-center gap-2 text-white/70">
                      <GlobeAltIcon className="w-4 h-4" />
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        {profile.website}
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>

            {!isEditing && (
              <div className="mt-6 pt-6 border-t border-white/10">
                <div className="flex items-center gap-6 text-sm text-white/70">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" />
                    <span>
                      Membro desde {formatDate(new Date(profile.joinedAt))}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <ShieldCheckIcon className="w-4 h-4" />
                    <span>
                      Último acesso {formatDate(new Date(profile.lastActiveAt))}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats and Achievements */}
        <div className="space-y-6">
          {/* Statistics */}
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <ChartBarIcon className="w-5 h-5 text-blue-400" />
              Estatísticas
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">
                  Tarefas Concluídas
                </span>
                <span className="text-white font-semibold">
                  {stats.tasksCompleted}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">Notas Criadas</span>
                <span className="text-white font-semibold">
                  {stats.notesCreated}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">Metas Alcançadas</span>
                <span className="text-white font-semibold">
                  {stats.goalsAchieved}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">Dias Ativos</span>
                <span className="text-white font-semibold">
                  {stats.daysActive}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">Sequência Atual</span>
                <span className="text-orange-400 font-semibold flex items-center gap-1">
                  <FireIcon className="w-4 h-4" />
                  {stats.currentStreak}
                </span>
              </div>

              <hr className="border-white/10" />

              <div className="flex items-center justify-between">
                <span className="text-white/70 text-sm">Produtividade</span>
                <span className="text-green-400 font-semibold">
                  {stats.productivityScore}%
                </span>
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <TrophyIcon className="w-5 h-5 text-yellow-400" />
              Conquistas
            </h3>

            <div className="space-y-3">
              {achievements.map((achievement) => {
                const Icon = achievement.icon
                return (
                  <div
                    key={achievement.id}
                    className={`p-3 rounded-xl border transition-all ${
                      achievement.earned
                        ? 'bg-yellow-500/20 border-yellow-500/30'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Icon
                        className={`w-6 h-6 mt-1 ${
                          achievement.earned
                            ? 'text-yellow-400'
                            : 'text-white/50'
                        }`}
                      />

                      <div className="flex-1">
                        <h4
                          className={`font-medium ${
                            achievement.earned
                              ? 'text-yellow-300'
                              : 'text-white/70'
                          }`}
                        >
                          {achievement.title}
                        </h4>
                        <p className="text-sm text-white/50 mb-2">
                          {achievement.description}
                        </p>

                        {!achievement.earned && (
                          <div className="w-full bg-white/10 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full transition-all"
                              style={{
                                width: `${(achievement.progress / achievement.total) * 100}%`,
                              }}
                            />
                          </div>
                        )}

                        <p className="text-xs text-white/50 mt-1">
                          {achievement.progress} / {achievement.total}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
