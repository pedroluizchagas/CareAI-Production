# 📦 Mobile App - Atualização de Dependências

## 🚀 **Comandos para Resolver os Problemas**

### **1. Instalar dependências atualizadas:**

```powershell
cd web-mobile/mobile-app
npm install
```

### **2. Se houver conflitos, forçar instalação:**

```powershell
npm install --force
```

### **3. Limpar cache e reiniciar:**

```powershell
npx expo start --clear
```

## ✅ **Problemas Resolvidos:**

### **1. Loop Infinito (Maximum update depth exceeded):**

- ✅ **Corrigido:** Adicionado `shallow` do Zustand nos selectors
- ✅ **Corrigido:** Removido `fetchTasks` das dependências do useEffect
- ✅ **Corrigido:** Memoizado cálculos de métricas com `useMemo`
- ✅ **Corrigido:** Erros de sintaxe no `tasksStore.ts`

### **2. Incompatibilidade de Versões React:**

- ✅ **Corrigido:** React atualizado para `19.1.0` (ambos react e react-dom)
- ✅ **Corrigido:** Todas as dependências atualizadas para versões compatíveis

### **3. Dependências Desatualizadas:**

- ✅ **Atualizado:** `@expo/metro-runtime` → `~6.1.2`
- ✅ **Atualizado:** `@react-native-async-storage/async-storage` → `2.2.0`
- ✅ **Atualizado:** `expo-linking` → `~8.0.8`
- ✅ **Atualizado:** `expo-router` → `~6.0.6`
- ✅ **Atualizado:** `expo-status-bar` → `~3.0.8`
- ✅ **Atualizado:** `react-native-gesture-handler` → `~2.28.0`
- ✅ **Atualizado:** `react-native-reanimated` → `~4.1.0`
- ✅ **Atualizado:** `react-native-safe-area-context` → `~5.6.0`
- ✅ **Atualizado:** `react-native-screens` → `~4.16.0`
- ✅ **Atualizado:** `react-native-svg` → `15.12.1`
- ✅ **Atualizado:** `react-native-web` → `^0.21.0`
- ✅ **Atualizado:** `@types/react` → `~19.1.10`
- ✅ **Atualizado:** `typescript` → `~5.9.2`

## 🔧 **Otimizações de Performance Aplicadas:**

### **Zustand Store:**

```ts
// Antes (causava loop infinito)
export const useTasks = () => useTasksStore((state) => state.getFilteredTasks())

// Depois (com shallow comparison)
export const useTasks = () =>
  useTasksStore((state) => state.getFilteredTasks(), shallow)
```

### **DashboardScreen:**

```ts
// Antes (causava re-renders desnecessários)
useEffect(() => {
  fetchTasks({ page: 1 })
}, [fetchTasks])

// Depois (evita loop infinito)
useEffect(() => {
  fetchTasks({ page: 1 })
}, [])

// Métricas memoizadas
const dashboardMetrics = useMemo(
  () => ({
    // ... cálculos
  }),
  [tasks]
)
```

## 🎯 **Resultado Esperado:**

Após executar os comandos acima:

- ✅ **Sem warnings** de versões incompatíveis
- ✅ **Sem loop infinito** (Maximum update depth exceeded)
- ✅ **Performance otimizada** com shallow comparisons
- ✅ **App funcionando** perfeitamente

## 🚨 **Próximo Passo - API/Network:**

O erro de API ainda permanece:

```
API Error: {"message": "Network Error", "url": "/tasks"}
```

**Soluções:**

1. **Backend não está rodando** - Iniciar servidor backend
2. **URL incorreta** - Verificar configuração da API no `client.ts`
3. **CORS/Network** - Ajustar configurações de rede

Para resolver, verifique:

```ts
// src/infrastructure/api/client.ts
const baseURL = 'http://localhost:3000' // Ajustar conforme necessário
```

## 📱 **Como Testar Agora:**

```powershell
# 1. Instalar dependências
npm install

# 2. Iniciar (deve rodar sem erros de loop infinito)
npm start

# 3. Testar no navegador primeiro
# Pressionar 'w' no terminal
```

**Agora o app deve rodar sem os erros de loop infinito!** 🎉
