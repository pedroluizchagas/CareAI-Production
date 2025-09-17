# 🛠️ CareAI - Guia de Implementação Técnica

**Data:** 2025-01-20  
**Versão:** 1.0  
**Target:** Engineering Team

---

## 🎯 Visão Geral da Implementação

Este guia detalha **como executar** as correções e melhorias identificadas na análise técnica, com foco específico na **correção do mobile-app** e **preparação para produção**.

---

## 📱 PRIORIDADE 1: Mobile App - Correções Críticas

### 🔴 Issue #1: API Integration Quebrada

#### **Problema Identificado:**

```typescript
// ❌ ATUAL - web-mobile/mobile-app/src/infrastructure/api/client.ts
const API_CONFIG = {
  BASE_URL: __DEV__
    ? 'http://localhost:8080/api' // ERRADO: Backend roda na porta 4000
    : 'https://api.careai.app/api',
}
```

#### **Solução Implementar:**

**1. Corrigir configuração de API:**

```typescript
// ✅ NOVO - web-mobile/mobile-app/src/infrastructure/api/client.ts
const API_CONFIG = {
  BASE_URL: __DEV__
    ? 'http://localhost:4000/api' // ✅ Porta correta do API Gateway
    : process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.careai.app/api',
  TIMEOUT: 30000,
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000,
} as const

// ✅ Adicionar health check
export const testApiConnection = async (): Promise<boolean> => {
  try {
    const response = await axios.get(
      `${API_CONFIG.BASE_URL.replace('/api', '')}/health`
    )
    return response.status === 200
  } catch (error) {
    console.error('API Connection failed:', error)
    return false
  }
}
```

**2. Criar arquivo de environment:**

```bash
# web-mobile/mobile-app/.env.local
EXPO_PUBLIC_API_BASE_URL=http://localhost:4000/api
EXPO_PUBLIC_CHAT_GATEWAY_URL=ws://localhost:4000/ws
EXPO_PUBLIC_NLU_PIPELINE_URL=http://localhost:8000
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_DEBUG_API=true
```

**3. Atualizar app.config.js:**

```javascript
// web-mobile/mobile-app/app.config.js
export default {
  expo: {
    name: 'CareAI',
    slug: 'careai',
    extra: {
      apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
      chatGatewayUrl: process.env.EXPO_PUBLIC_CHAT_GATEWAY_URL,
      nluPipelineUrl: process.env.EXPO_PUBLIC_NLU_PIPELINE_URL,
    },
  },
}
```

#### **Como Testar:**

```bash
# 1. Iniciar backend
cd services/api-gateway
go run cmd/server/main.go

# 2. Em outro terminal, testar mobile
cd web-mobile/mobile-app
npm start
# Verificar se conecta na porta 4000
```

### 🔴 Issue #2: Authentication Flow Não Funcional

#### **Problema Identificado:**

- AuthService implementado mas nunca testado com backend real
- Login/Register screens sem integração funcional
- Token storage sem validação

#### **Solução Implementar:**

**1. Corrigir AuthService:**

```typescript
// web-mobile/mobile-app/src/infrastructure/services/AuthService.ts

class AuthService {
  // ✅ Corrigir método de login
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    try {
      console.log('AuthService: Attempting login for:', credentials.email)

      // ✅ Endpoint correto
      const response = await apiClient.post<AuthResponse>(
        '/auth/login', // Remove /api pois já está na base URL
        credentials
      )

      // ✅ Validar response structure
      if (!response.data.user || !response.data.access_token) {
        throw new Error('Invalid response format from server')
      }

      // ✅ Store auth data
      await this.storeAuthData(response.data)

      // ✅ Set current user
      this.currentUser = response.data.user

      console.log(
        'AuthService: Login successful for user:',
        response.data.user.id
      )
      return response.data
    } catch (error) {
      console.error('AuthService: Login failed:', error)
      throw this.transformError(error)
    }
  }

  // ✅ Implementar método de validação de token
  async validateToken(): Promise<boolean> {
    try {
      const token = await this.getStoredToken()
      if (!token) return false

      const response = await apiClient.get('/auth/validate', {
        headers: { Authorization: `Bearer ${token}` },
      })

      return response.status === 200
    } catch (error) {
      console.error('Token validation failed:', error)
      return false
    }
  }

  // ✅ Melhorar error transformation
  private transformError(error: any): ApiError {
    if (error.response?.data) {
      return {
        code: error.response.data.code || 'API_ERROR',
        message: error.response.data.message || error.message,
        details: error.response.data.details,
        status: error.response.status,
      }
    }

    return {
      code: 'NETWORK_ERROR',
      message: 'Erro de conexão. Verifique sua internet.',
      status: 0,
    }
  }
}
```

**2. Corrigir AuthStore:**

```typescript
// web-mobile/mobile-app/src/domain/stores/authStore.ts

export const useAuthStore = create<AuthState>()(
  subscribeWithSelector((set, get) => ({
    // ... state inicial

    // ✅ Melhorar initialize
    initialize: async () => {
      try {
        set({ isLoading: true, error: null })

        await authService.initialize()

        // ✅ Validar token se existir
        const isValidToken = await authService.validateToken()
        const user = isValidToken ? authService.getCurrentUser() : null

        set({
          user,
          isAuthenticated: !!user,
          isInitialized: true,
          isLoading: false,
        })

        console.log('AuthStore initialized:', {
          isAuthenticated: !!user,
          userId: user?.id,
        })
      } catch (error) {
        console.error('AuthStore initialization failed:', error)
        set({
          error: error as ApiError,
          isInitialized: true,
          isLoading: false,
        })
      }
    },

    // ✅ Melhorar login com retry
    login: async (credentials: LoginRequest) => {
      try {
        set({ isLoading: true, error: null })

        const response = await authService.login(credentials)

        set({
          user: response.user,
          isAuthenticated: true,
          isLoading: false,
        })

        console.log('AuthStore: Login successful for user:', response.user.id)
      } catch (error) {
        console.error('AuthStore: Login failed:', error)
        set({
          error: error as ApiError,
          isLoading: false,
        })
        throw error
      }
    },
  }))
)
```

**3. Corrigir LoginScreen:**

```typescript
// web-mobile/mobile-app/src/presentation/screens/LoginScreen.tsx

const LoginScreen: React.FC = () => {
  const navigation = useNavigation()
  const { login, isLoading, error, clearError } = useAuthStore()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  // ✅ Handler real de login
  const handleLogin = async () => {
    try {
      clearError()

      // ✅ Validação básica
      if (!formData.email || !formData.password) {
        Toast.show({
          type: 'error',
          text1: 'Campos obrigatórios',
          text2: 'Por favor, preencha email e senha',
        })
        return
      }

      await login(formData)

      // ✅ Sucesso - navegar para dashboard
      Toast.show({
        type: 'success',
        text1: 'Login realizado com sucesso!',
      })

      navigation.navigate('Dashboard')
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Erro no login',
        text2: error.message || 'Verifique suas credenciais',
      })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-1 justify-center px-6">
        <Text className="text-3xl font-bold text-center mb-8">
          Entrar no CareAI
        </Text>

        <Input
          placeholder="Email"
          value={formData.email}
          onChangeText={(email) => setFormData((prev) => ({ ...prev, email }))}
          keyboardType="email-address"
          autoCapitalize="none"
          className="mb-4"
        />

        <Input
          placeholder="Senha"
          value={formData.password}
          onChangeText={(password) =>
            setFormData((prev) => ({ ...prev, password }))
          }
          secureTextEntry
          className="mb-6"
        />

        <Button onPress={handleLogin} disabled={isLoading} className="mb-4">
          {isLoading ? 'Entrando...' : 'Entrar'}
        </Button>

        {error && (
          <Text className="text-red-600 text-center mb-4">{error.message}</Text>
        )}

        <Button variant="ghost" onPress={() => navigation.navigate('Register')}>
          Não tem conta? Cadastre-se
        </Button>
      </View>
    </SafeAreaView>
  )
}
```

#### **Como Testar:**

```bash
# 1. Testar credenciais válidas (usar admin@careai.com / password123)
# 2. Testar credenciais inválidas
# 3. Testar sem internet
# 4. Verificar se token é armazenado
# 5. Testar auto-login
```

### 🔴 Issue #3: State Management com Mock Data

#### **Problema Identificado:**

- Todos os stores usam dados fictícios
- CRUD operations simuladas
- Sem persistência real

#### **Solução Implementar:**

**1. Corrigir TasksStore:**

```typescript
// web-mobile/mobile-app/src/domain/stores/tasksStore.ts

const useTasksStore = create<TasksState>()(
  subscribeWithSelector((set, get) => ({
    tasks: [], // ✅ Começar vazio
    isLoading: false,
    error: null,

    // ✅ Fetch real do backend
    fetchTasks: async () => {
      try {
        set({ isLoading: true, error: null })

        const response = await apiClient.get<{ tasks: Task[] }>('/tasks')

        set({
          tasks: response.data.tasks || [],
          isLoading: false,
        })

        console.log(
          `TasksStore: Loaded ${response.data.tasks?.length || 0} tasks`
        )
      } catch (error) {
        console.error('TasksStore: Failed to fetch tasks:', error)
        set({
          error: error as ApiError,
          isLoading: false,
        })
      }
    },

    // ✅ Create real
    createTask: async (taskData: CreateTaskRequest) => {
      try {
        set({ error: null })

        const response = await apiClient.post<{ task: Task }>(
          '/tasks',
          taskData
        )

        set((state) => ({
          tasks: [response.data.task, ...state.tasks],
        }))

        console.log('TasksStore: Task created:', response.data.task.id)
        return response.data.task
      } catch (error) {
        console.error('TasksStore: Failed to create task:', error)
        set({ error: error as ApiError })
        throw error
      }
    },

    // ✅ Update real
    updateTask: async (taskId: string, updates: Partial<Task>) => {
      try {
        set({ error: null })

        const response = await apiClient.put<{ task: Task }>(
          `/tasks/${taskId}`,
          updates
        )

        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? response.data.task : task
          ),
        }))

        console.log('TasksStore: Task updated:', taskId)
        return response.data.task
      } catch (error) {
        console.error('TasksStore: Failed to update task:', error)
        set({ error: error as ApiError })
        throw error
      }
    },

    // ✅ Delete real
    deleteTask: async (taskId: string) => {
      try {
        set({ error: null })

        await apiClient.delete(`/tasks/${taskId}`)

        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
        }))

        console.log('TasksStore: Task deleted:', taskId)
      } catch (error) {
        console.error('TasksStore: Failed to delete task:', error)
        set({ error: error as ApiError })
        throw error
      }
    },

    // ✅ Toggle complete real
    toggleComplete: async (taskId: string) => {
      try {
        const response = await apiClient.patch<{ task: Task }>(
          `/tasks/${taskId}/toggle`
        )

        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? response.data.task : task
          ),
        }))

        return response.data.task
      } catch (error) {
        console.error('TasksStore: Failed to toggle task:', error)
        throw error
      }
    },
  }))
)
```

**2. Corrigir DashboardScreen:**

```typescript
// web-mobile/mobile-app/src/presentation/screens/DashboardScreen.tsx

const DashboardScreen: React.FC = () => {
  const { user } = useAuthStore()
  const { tasks, isLoading, error, fetchTasks, createTask, toggleComplete } =
    useTasksStore()

  const [refreshing, setRefreshing] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)

  // ✅ Carregar dados na inicialização
  useEffect(() => {
    if (user) {
      fetchTasks()
    }
  }, [user, fetchTasks])

  // ✅ Pull to refresh real
  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await fetchTasks()
    } catch (error) {
      console.error('Failed to refresh:', error)
    } finally {
      setRefreshing(false)
    }
  }, [fetchTasks])

  // ✅ Toggle task real
  const handleToggleTask = useCallback(
    async (taskId: string) => {
      try {
        await toggleComplete(taskId)
        Toast.show({
          type: 'success',
          text1: 'Tarefa atualizada!',
        })
      } catch (error: any) {
        Toast.show({
          type: 'error',
          text1: 'Erro ao atualizar tarefa',
          text2: error.message,
        })
      }
    },
    [toggleComplete]
  )

  // ✅ Create task real
  const handleCreateTask = useCallback(
    async (taskData: CreateTaskRequest) => {
      try {
        await createTask(taskData)
        setShowCreateModal(false)
        Toast.show({
          type: 'success',
          text1: 'Tarefa criada com sucesso!',
        })
      } catch (error: any) {
        Toast.show({
          type: 'error',
          text1: 'Erro ao criar tarefa',
          text2: error.message,
        })
      }
    },
    [createTask]
  )

  // ✅ Calcular stats reais
  const taskStats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter((t) => t.completed).length
    const pending = total - completed
    const overdue = tasks.filter(
      (t) => t.due_date && new Date(t.due_date) < new Date() && !t.completed
    ).length

    return { total, completed, pending, overdue }
  }, [tasks])

  // ✅ Loading state
  if (isLoading && tasks.length === 0) {
    return <LoadingScreen />
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        className="flex-1"
      >
        {/* Header */}
        <View className="px-6 pt-6 pb-4">
          <Text className="text-2xl font-bold text-gray-900">
            Olá, {user?.name || 'Usuário'}! 👋
          </Text>
          <Text className="text-gray-600 mt-1">Como está seu dia hoje?</Text>
        </View>

        {/* Stats Cards - Dados Reais */}
        <View className="px-6 mb-6">
          <View className="flex-row justify-between">
            <StatsCard
              title="Total"
              value={taskStats.total}
              color="text-blue-600"
              bgColor="bg-blue-100"
            />
            <StatsCard
              title="Pendentes"
              value={taskStats.pending}
              color="text-orange-600"
              bgColor="bg-orange-100"
            />
            <StatsCard
              title="Concluídas"
              value={taskStats.completed}
              color="text-green-600"
              bgColor="bg-green-100"
            />
          </View>

          {taskStats.overdue > 0 && (
            <View className="mt-4">
              <StatsCard
                title="Atrasadas"
                value={taskStats.overdue}
                color="text-red-600"
                bgColor="bg-red-100"
                fullWidth
              />
            </View>
          )}
        </View>

        {/* Tarefas de Hoje - Dados Reais */}
        <View className="px-6 mb-6">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-lg font-semibold text-gray-900">
              Tarefas de Hoje
            </Text>
            <Button
              variant="ghost"
              size="sm"
              onPress={() => setShowCreateModal(true)}
            >
              + Nova
            </Button>
          </View>

          {tasks.length === 0 ? (
            <View className="bg-white rounded-lg p-6 items-center">
              <Text className="text-gray-500 text-center">
                Nenhuma tarefa encontrada.{'\n'}
                Que tal criar sua primeira tarefa?
              </Text>
              <Button onPress={() => setShowCreateModal(true)} className="mt-4">
                Criar Primeira Tarefa
              </Button>
            </View>
          ) : (
            <View className="space-y-3">
              {tasks.slice(0, 5).map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={() => handleToggleTask(task.id)}
                />
              ))}

              {tasks.length > 5 && (
                <Button
                  variant="ghost"
                  onPress={() => navigation.navigate('Tasks')}
                >
                  Ver todas ({tasks.length}) →
                </Button>
              )}
            </View>
          )}
        </View>

        {/* Error Display */}
        {error && (
          <View className="px-6 mb-6">
            <View className="bg-red-50 border border-red-200 rounded-lg p-4">
              <Text className="text-red-800 font-medium">
                Erro ao carregar dados
              </Text>
              <Text className="text-red-600 text-sm mt-1">{error.message}</Text>
              <Button
                variant="ghost"
                size="sm"
                onPress={() => fetchTasks()}
                className="mt-2"
              >
                Tentar novamente
              </Button>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <QuickActions />
      </ScrollView>

      {/* Create Task Modal */}
      <CreateTaskModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateTask}
      />
    </SafeAreaView>
  )
}
```

#### **Como Testar:**

```bash
# 1. Verificar se tasks carregam do backend
# 2. Testar criação de nova task
# 3. Testar toggle complete
# 4. Testar pull-to-refresh
# 5. Verificar stats calculadas corretamente
```

### 🔴 Issue #4: Navigation Problems

#### **Problema Identificado:**

```typescript
// TODO não resolvido
const ProfileScreen: React.FC = () => {
  return <DashboardScreen /> // ❌ Gambiarra temporária
}
```

#### **Solução Implementar:**

**1. Criar ProfileScreen real:**

```typescript
// web-mobile/mobile-app/src/presentation/screens/ProfileScreen.tsx

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation()
  const { user, updateUser, logout, isLoading } = useAuthStore()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  })

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
      })
    }
  }, [user])

  const handleSave = async () => {
    try {
      await updateUser(formData)
      setIsEditing(false)
      Toast.show({
        type: 'success',
        text1: 'Perfil atualizado com sucesso!',
      })
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Erro ao atualizar perfil',
        text2: error.message,
      })
    }
  }

  const handleLogout = async () => {
    Alert.alert('Sair da conta', 'Tem certeza que deseja sair?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout()
            navigation.navigate('Login')
          } catch (error: any) {
            Toast.show({
              type: 'error',
              text1: 'Erro ao sair',
              text2: error.message,
            })
          }
        },
      },
    ])
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="bg-purple-600 px-6 py-8">
          <View className="items-center">
            <View className="w-20 h-20 bg-white rounded-full items-center justify-center mb-4">
              <Text className="text-2xl font-bold text-purple-600">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <Text className="text-white text-xl font-bold">
              {user?.name || 'Usuário'}
            </Text>
            <Text className="text-purple-200">
              {user?.email || 'email@exemplo.com'}
            </Text>
          </View>
        </View>

        {/* Profile Form */}
        <View className="px-6 py-6">
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-lg font-semibold">Informações Pessoais</Text>
            <Button
              variant={isEditing ? 'default' : 'ghost'}
              size="sm"
              onPress={() => (isEditing ? handleSave() : setIsEditing(true))}
              disabled={isLoading}
            >
              {isEditing ? 'Salvar' : 'Editar'}
            </Button>
          </View>

          <View className="space-y-4">
            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Nome
              </Text>
              <Input
                value={formData.name}
                onChangeText={(name) =>
                  setFormData((prev) => ({ ...prev, name }))
                }
                editable={isEditing}
                className={!isEditing ? 'bg-gray-100' : ''}
              />
            </View>

            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Email
              </Text>
              <Input
                value={formData.email}
                onChangeText={(email) =>
                  setFormData((prev) => ({ ...prev, email }))
                }
                editable={isEditing}
                keyboardType="email-address"
                className={!isEditing ? 'bg-gray-100' : ''}
              />
            </View>

            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Telefone
              </Text>
              <Input
                value={formData.phone}
                onChangeText={(phone) =>
                  setFormData((prev) => ({ ...prev, phone }))
                }
                editable={isEditing}
                keyboardType="phone-pad"
                className={!isEditing ? 'bg-gray-100' : ''}
              />
            </View>

            <View>
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Bio
              </Text>
              <Input
                value={formData.bio}
                onChangeText={(bio) =>
                  setFormData((prev) => ({ ...prev, bio }))
                }
                editable={isEditing}
                multiline
                numberOfLines={3}
                className={!isEditing ? 'bg-gray-100' : ''}
              />
            </View>
          </View>

          {isEditing && (
            <Button
              variant="ghost"
              onPress={() => {
                setIsEditing(false)
                setFormData({
                  name: user?.name || '',
                  email: user?.email || '',
                  phone: user?.phone || '',
                  bio: user?.bio || '',
                })
              }}
              className="mt-4"
            >
              Cancelar
            </Button>
          )}
        </View>

        {/* Settings */}
        <View className="px-6 py-6 border-t border-gray-200">
          <Text className="text-lg font-semibold mb-4">Configurações</Text>

          <View className="space-y-3">
            <Button
              variant="ghost"
              onPress={() => navigation.navigate('Settings')}
              className="justify-start"
            >
              ⚙️ Configurações do App
            </Button>

            <Button
              variant="ghost"
              onPress={() => navigation.navigate('ChangePassword')}
              className="justify-start"
            >
              🔒 Alterar Senha
            </Button>

            <Button
              variant="ghost"
              onPress={handleLogout}
              className="justify-start text-red-600"
            >
              🚪 Sair da Conta
            </Button>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
```

**2. Atualizar AppNavigator:**

```typescript
// web-mobile/mobile-app/src/presentation/navigation/AppNavigator.tsx

// ✅ Remover gambiarra
const TabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Calendar" component={CalendarScreen} />
      <Tab.Screen name="Goals" component={GoalsScreen} />
      <Tab.Screen name="Notes" component={NotesScreen} />
      <Tab.Screen name="Finances" component={FinancesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} /> {/* ✅ Screen real */}
    </Tab.Navigator>
  )
}
```

#### **Como Testar:**

```bash
# 1. Navegar para Profile tab
# 2. Verificar se dados do usuário aparecem
# 3. Testar edição de perfil
# 4. Testar logout
# 5. Verificar navegação entre telas
```

---

## 🚀 PRIORIDADE 2: Production Deployment

### **1. Configurar Environment de Produção**

#### **Backend - API Gateway:**

```bash
# services/api-gateway/.env.production
DATABASE_URL=postgres://user:pass@production-db:5432/careai_prod
JWT_SECRET=super-secure-production-jwt-secret-key-256-bits
REDIS_URL=redis://production-redis:6379
PORT=4000
ENVIRONMENT=production
CORS_ORIGINS=https://app.careai.com,https://careai.com
```

#### **Mobile App - Production Build:**

```bash
# web-mobile/mobile-app/.env.production
EXPO_PUBLIC_API_BASE_URL=https://api.careai.com/api
EXPO_PUBLIC_CHAT_GATEWAY_URL=wss://api.careai.com/ws
EXPO_PUBLIC_NLU_PIPELINE_URL=https://nlu.careai.com
EXPO_PUBLIC_APP_ENV=production
EXPO_PUBLIC_DEBUG_API=false
```

### **2. Docker Compose para Produção**

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: careai_prod
      POSTGRES_USER: careai
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./services/database/init:/docker-entrypoint-initdb.d
    ports:
      - '5432:5432'
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U careai']
      interval: 30s
      timeout: 10s
      retries: 3

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - '6379:6379'
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 30s
      timeout: 10s
      retries: 3

  api-gateway:
    build:
      context: ./services/api-gateway
      dockerfile: Dockerfile
    environment:
      - DATABASE_URL=postgres://careai:${POSTGRES_PASSWORD}@postgres:5432/careai_prod
      - REDIS_URL=redis://redis:6379
      - JWT_SECRET=${JWT_SECRET}
    ports:
      - '4000:4000'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ['CMD', 'curl', '-f', 'http://localhost:4000/health']
      interval: 30s
      timeout: 10s
      retries: 3
    restart: unless-stopped

  chat-gateway:
    build:
      context: ./services/chat-gateway
      dockerfile: Dockerfile
    environment:
      - REDIS_URL=redis://redis:6379
      - NLU_PIPELINE_URL=http://nlu-pipeline:8000
    ports:
      - '4001:4000'
    depends_on:
      redis:
        condition: service_healthy
    restart: unless-stopped

  nlu-pipeline:
    build:
      context: ./services/nlu-pipeline
      dockerfile: Dockerfile
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    ports:
      - '8000:8000'
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - '80:80'
      - '443:443'
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - api-gateway
      - chat-gateway
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### **3. Nginx Configuration**

```nginx
# nginx.conf
events {
    worker_connections 1024;
}

http {
    upstream api_backend {
        server api-gateway:4000;
    }

    upstream chat_backend {
        server chat-gateway:4000;
    }

    server {
        listen 80;
        server_name api.careai.com;

        # Redirect HTTP to HTTPS
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name api.careai.com;

        ssl_certificate /etc/nginx/ssl/careai.crt;
        ssl_certificate_key /etc/nginx/ssl/careai.key;

        # API Gateway
        location /api/ {
            proxy_pass http://api_backend/api/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Health check
        location /health {
            proxy_pass http://api_backend/health;
        }

        # WebSocket for chat
        location /ws {
            proxy_pass http://chat_backend/ws;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }
    }
}
```

---

## 📋 Checklist de Implementação

### **Semana 1: Mobile App Fixes**

#### Dia 1-2: API Integration

- [ ] Corrigir BASE_URL para porta 4000
- [ ] Criar arquivo .env.local com variáveis corretas
- [ ] Implementar testApiConnection()
- [ ] Testar conectividade básica
- [ ] Verificar health check funcionando

#### Dia 3-4: Authentication

- [ ] Corrigir AuthService.login()
- [ ] Implementar validateToken()
- [ ] Corrigir AuthStore.initialize()
- [ ] Atualizar LoginScreen com handlers reais
- [ ] Testar login/logout completo

#### Dia 5-7: Data Integration

- [ ] Substituir mock data no TasksStore
- [ ] Implementar CRUD operations reais
- [ ] Atualizar DashboardScreen
- [ ] Implementar error handling robusto
- [ ] Testar todas operações CRUD

### **Semana 2: Core Features**

#### Dia 1-2: Tasks Management

- [ ] Implementar filtering real
- [ ] Adicionar search functionality
- [ ] Implementar pull-to-refresh
- [ ] Testar performance com muitas tasks
- [ ] Implementar loading states

#### Dia 3-4: Profile & Navigation

- [ ] Criar ProfileScreen completo
- [ ] Implementar update profile
- [ ] Corrigir navigation issues
- [ ] Testar fluxo completo de navegação
- [ ] Implementar logout funcional

#### Dia 5-7: Real-time Features

- [ ] Conectar WebSocket para chat
- [ ] Implementar message sending/receiving
- [ ] Testar reconnection logic
- [ ] Implementar typing indicators
- [ ] Testar chat com IA

### **Semana 3: Production Readiness**

#### Dia 1-2: Environment Setup

- [ ] Configurar .env.production
- [ ] Criar docker-compose.prod.yml
- [ ] Configurar nginx
- [ ] Setup SSL certificates
- [ ] Testar deploy local

#### Dia 3-4: Security & Performance

- [ ] Implementar secure storage
- [ ] Configurar certificate pinning
- [ ] Otimizar bundle size
- [ ] Implementar code splitting
- [ ] Performance testing

#### Dia 5-7: Monitoring & Analytics

- [ ] Setup Sentry crash reporting
- [ ] Implementar analytics events
- [ ] Configurar health monitoring
- [ ] Setup alerting
- [ ] Load testing

### **Semana 4: Launch Preparation**

#### Dia 1-3: Testing

- [ ] Unit tests > 80% coverage
- [ ] Integration tests críticos
- [ ] E2E tests user journeys
- [ ] Performance benchmarks
- [ ] Security audit

#### Dia 4-5: App Store Preparation

- [ ] App icons todas resoluções
- [ ] Screenshots otimizadas
- [ ] Store descriptions
- [ ] Privacy policy
- [ ] Terms of service

#### Dia 6-7: Beta Launch

- [ ] Deploy produção
- [ ] Beta testing
- [ ] Feedback collection
- [ ] Bug fixes críticos
- [ ] Performance monitoring

---

## 🎯 Comandos de Execução

### **Desenvolvimento Local:**

```bash
# 1. Iniciar backend completo
docker-compose -f docker-compose.dev.yml up -d

# 2. Verificar saúde dos serviços
curl http://localhost:4000/health  # API Gateway
curl http://localhost:4000/health  # Chat Gateway
curl http://localhost:8000/health  # NLU Pipeline

# 3. Iniciar mobile app
cd web-mobile/mobile-app
npm start

# 4. Testar integração
# - Abrir app no simulador/device
# - Fazer login com admin@careai.com / password123
# - Verificar se dados carregam
# - Testar CRUD operations
```

### **Deploy Produção:**

```bash
# 1. Build e deploy
docker-compose -f docker-compose.prod.yml up -d

# 2. Verificar deploy
curl https://api.careai.com/health

# 3. Mobile app build
cd web-mobile/mobile-app
eas build --platform all

# 4. Submit to stores
eas submit --platform all
```

---

## 📞 Suporte e Escalação

**Mobile Lead:** Responsável por correções mobile  
**Backend Lead:** Suporte para integração API  
**DevOps:** Deploy e infraestrutura  
**QA:** Testing e validação

**Emergency:** Para problemas críticos que impedem desenvolvimento

---

**Status:** 🚀 **READY FOR IMPLEMENTATION**  
**Start Date:** Imediatamente  
**Timeline:** 4 semanas para production-ready  
**Success Criteria:** Mobile app 100% funcional + Deploy produção
