# Guia de Testes e Infraestrutura

Este guia descreve a infraestrutura de testes, gerenciamento de estado com Zustand e melhorias de type safety implementadas no projeto.

## 📋 Índice

- [Infraestrutura de Testes](#infraestrutura-de-testes)
- [Gerenciamento de Estado com Zustand](#gerenciamento-de-estado-com-zustand)
- [Melhorias de Type Safety](#melhorias-de-type-safety)
- [Comandos Disponíveis](#comandos-disponíveis)
- [Exemplos de Uso](#exemplos-de-uso)

## 🧪 Infraestrutura de Testes

### Configuração

A infraestrutura de testes inclui:

- **Jest** para testes unitários e de integração
- **React Testing Library** para testes de componentes
- **Playwright** para testes end-to-end
- **Utilities** personalizadas para facilitar os testes

### Estrutura de Arquivos

```
src/
├── tests/
│   ├── utils/
│   │   └── test-utils.tsx      # Utilities para testes
│   └── examples/
│       └── component.test.tsx  # Exemplos de testes
├── e2e/
│   ├── global-setup.ts         # Setup global E2E
│   ├── global-teardown.ts      # Teardown global E2E
│   └── examples/
│       └── chat-flow.e2e.ts    # Exemplos de testes E2E
├── jest.config.js              # Configuração do Jest
├── jest.setup.js               # Setup do Jest
└── playwright.config.ts        # Configuração do Playwright
```

### Testes Unitários

```typescript
import { render, screen, fireEvent } from '../utils/test-utils'
import { Button } from '@/presentation/components/ui/Button'

describe('Button Component', () => {
  it('should render correctly', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('should handle click events', () => {
    const handleClick = jest.fn()
    render(<Button onClick={handleClick}>Click me</Button>)

    fireEvent.click(screen.getByRole('button'))
    expect(handleClick).toHaveBeenCalledTimes(1)
  })
})
```

### Testes de Integração

```typescript
import { render, screen, waitFor } from '../utils/test-utils'
import { ChatPage } from '@/app/chat/page'

describe('Chat Integration', () => {
  it('should send message and receive response', async () => {
    render(<ChatPage />)

    const input = screen.getByPlaceholderText('Digite sua mensagem...')
    const sendButton = screen.getByRole('button', { name: /enviar/i })

    fireEvent.change(input, { target: { value: 'Hello' } })
    fireEvent.click(sendButton)

    await waitFor(() => {
      expect(screen.getByText('Hello')).toBeInTheDocument()
    })
  })
})
```

### Testes End-to-End

```typescript
import { test, expect } from '@playwright/test'

test('should complete chat flow', async ({ page }) => {
  await page.goto('/chat')

  await page.fill('[data-testid="message-input"]', 'Hello')
  await page.click('[data-testid="send-button"]')

  await expect(page.locator('[data-role="user"]')).toContainText('Hello')
  await expect(page.locator('[data-role="assistant"]')).toBeVisible()
})
```

## 🗄️ Gerenciamento de Estado com Zustand

### Stores Implementadas

#### 1. Auth Store (`useAuthStore`)

```typescript
import { useAuthStore, useAuthActions } from '@/shared/stores/auth-store'

// Usar no componente
const { user, isAuthenticated, isLoading } = useAuthStore()
const { login, logout } = useAuthActions()

// Exemplo de uso
const handleLogin = async (email: string, password: string) => {
  const { login, setLoading } = useAuthActions()

  setLoading(true)
  try {
    const response = await authService.login(email, password)
    login(response.user, response.token, response.refreshToken)
  } catch (error) {
    console.error('Login failed:', error)
  } finally {
    setLoading(false)
  }
}
```

#### 2. Chat Store (`useChatStore`)

```typescript
import { useChatStore, useChatActions } from '@/shared/stores/chat-store'

// Usar no componente
const { conversations, activeConversation } = useChatStore()
const { sendMessage, createConversation } = useChatActions()

// Exemplo de uso
const handleSendMessage = async (content: string) => {
  await sendMessage(content)
}
```

#### 3. UI Store (`useUIStore`)

```typescript
import { useUIStore, useUIActions } from '@/shared/stores/ui-store'

// Usar no componente
const { theme, sidebarCollapsed } = useUIStore()
const { setTheme, toggleSidebar } = useUIActions()

// Exemplo de uso
const handleThemeToggle = () => {
  setTheme(theme === 'light' ? 'dark' : 'light')
}
```

### Características das Stores

- **Persistência**: Auth e UI stores persistem dados no localStorage
- **DevTools**: Integração com Redux DevTools para debugging
- **Type Safety**: Totalmente tipadas com TypeScript
- **Middleware**: Suporte para middleware personalizado

## 🔒 Melhorias de Type Safety

### Configuração do TypeScript

O projeto utiliza configurações rigorosas do TypeScript:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

### Utility Types

```typescript
import {
  NonEmptyString,
  EmailAddress,
  createNonEmptyString,
} from '@/shared/types/utility-types'

// Tipos branded para maior segurança
const email = createEmailAddress('user@example.com') // EmailAddress | null
const name = createNonEmptyString('John Doe') // NonEmptyString | null

// Estados assíncronos
type UserState = AsyncState<User, ApiError>
```

### Type Guards

```typescript
import {
  isString,
  isEmailAddress,
  isValidUser,
} from '@/shared/types/type-guards'

// Validação em runtime
const validateInput = (input: unknown) => {
  if (isString(input)) {
    // input é garantidamente string
    console.log(input.toUpperCase())
  }

  if (isEmailAddress(input)) {
    // input é garantidamente um email válido
    console.log(`Email: ${input}`)
  }
}

// Validação de objetos complexos
const user = await fetchUser()
if (isValidUser(user)) {
  // user é garantidamente um objeto User válido
  console.log(user.name) // NonEmptyString
  console.log(user.email) // EmailAddress
}
```

## 🚀 Comandos Disponíveis

### Testes

```bash
# Testes unitários
npm test                    # Executar todos os testes
npm run test:watch         # Executar em modo watch
npm run test:coverage      # Executar com cobertura

# Testes E2E
npm run test:e2e           # Executar testes E2E
npm run test:e2e:ui        # Executar com interface gráfica
npm run test:e2e:headed    # Executar com navegador visível
```

### Desenvolvimento

```bash
# Desenvolvimento
npm run dev                # Iniciar servidor de desenvolvimento
npm run build              # Build para produção
npm run start              # Iniciar servidor de produção

# Linting e Type Checking
npm run lint               # Executar linter
npm run lint:fix           # Corrigir problemas de lint
npm run type-check         # Verificar tipos
```

## 📚 Exemplos de Uso

### Testando Componentes com Stores

```typescript
import { render, screen } from '../utils/test-utils'
import { useAuthStore } from '@/shared/stores/auth-store'
import { UserProfile } from '@/components/UserProfile'

// Mock da store
jest.mock('@/shared/stores/auth-store')

describe('UserProfile', () => {
  it('should show user info when authenticated', () => {
    // Configurar mock
    (useAuthStore as jest.Mock).mockReturnValue({
      user: { name: 'John Doe', email: 'john@example.com' },
      isAuthenticated: true
    })

    render(<UserProfile />)

    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('john@example.com')).toBeInTheDocument()
  })
})
```

### Testando Hooks Customizados

```typescript
import { renderHook, act } from '@testing-library/react'
import { useChat } from '@/hooks/useChat'

describe('useChat', () => {
  it('should send message', async () => {
    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Hello')
    })

    expect(result.current.messages).toHaveLength(2) // user + assistant
    expect(result.current.messages[0].content).toBe('Hello')
  })
})
```

### Testando com Type Guards

```typescript
import { isApiResponse, isValidUser } from '@/shared/types/type-guards'

describe('API Integration', () => {
  it('should handle valid API response', async () => {
    const response = await fetchUser('123')

    // Validar estrutura da resposta
    expect(isApiResponse(response, isValidUser)).toBe(true)

    if (isApiResponse(response, isValidUser)) {
      // TypeScript sabe que response.data é um User válido
      expect(response.data.name).toBeDefined()
      expect(response.data.email).toBeDefined()
    }
  })
})
```

## 🔧 Configuração Adicional

### Configurar CI/CD

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm run test:coverage

      - name: Run E2E tests
        run: npm run test:e2e
```

### Configurar Husky (Pre-commit Hooks)

```bash
# Instalar husky
npm install --save-dev husky

# Configurar hooks
npx husky install
npx husky add .husky/pre-commit "npm run lint && npm run type-check && npm test"
```

## 📊 Métricas de Qualidade

- **Cobertura de Testes**: Meta de 80% para todas as métricas
- **Type Safety**: 100% de tipagem estrita
- **Linting**: Zero erros de ESLint
- **Performance**: Lighthouse score > 90

## 🐛 Debugging

### Debug de Testes

```bash
# Debug de testes específicos
npm test -- --testNamePattern="Button Component"

# Debug com node inspector
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Debug de Stores

```typescript
// Usar Redux DevTools
const store = useAuthStore()
console.log('Auth state:', store.getState())

// Log de actions
store.subscribe((state) => {
  console.log('State changed:', state)
})
```

## 🔗 Recursos Adicionais

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Zustand Documentation](https://docs.pmnd.rs/zustand/getting-started/introduction)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

**Nota**: Esta infraestrutura foi projetada para ser escalável e maintível. Sempre adicione testes ao implementar novas funcionalidades e mantenha os tipos atualizados.
