// Design System Components
// Following Atomic Design methodology: Atoms → Molecules → Organisms → Templates

// === ATOMS (Building blocks) ===
export * from './atoms'

// === MOLECULES (Simple combinations) ===
export * from './molecules'

// === ORGANISMS (Complex sections) ===
export { AppHeader, ChatContainer, ErrorBoundary } from './organisms'
export type {
  AppHeaderProps,
  ChatContainerProps,
  ChatMessage as ChatMessageData,
  ErrorBoundaryProps,
  ErrorFallbackProps,
} from './organisms'

// === TEMPLATES (Page layouts) ===
export * from './templates'

// === LEGACY (To be removed) ===
// Keep old Button export for backward compatibility during migration
export { Button as LegacyButton } from './ui/Button'
export type { ButtonProps as LegacyButtonProps } from './ui/Button'
