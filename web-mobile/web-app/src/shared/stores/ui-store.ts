import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { devtools } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'system'
type Language = 'pt-BR' | 'en-US' | 'es-ES'

interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  duration?: number
  createdAt: Date
  isRead: boolean
}

interface Modal {
  id: string
  component: string
  props?: Record<string, any>
  backdrop?: boolean
  closable?: boolean
}

interface UIState {
  // Theme & Appearance
  theme: Theme
  fontSize: 'small' | 'medium' | 'large'
  reducedMotion: boolean

  // Layout
  sidebarCollapsed: boolean
  sidebarWidth: number
  headerHeight: number

  // Notifications
  notifications: Notification[]

  // Modals
  modals: Modal[]

  // Loading states
  globalLoading: boolean
  loadingStates: Record<string, boolean>

  // Navigation
  breadcrumbs: Array<{ label: string; href?: string }>

  // Preferences
  language: Language
  timezone: string

  // Actions
  setTheme: (theme: Theme) => void
  setFontSize: (size: 'small' | 'medium' | 'large') => void
  setReducedMotion: (reduced: boolean) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setSidebarWidth: (width: number) => void
  setHeaderHeight: (height: number) => void
  addNotification: (
    notification: Omit<Notification, 'id' | 'createdAt' | 'isRead'>
  ) => string
  removeNotification: (id: string) => void
  markNotificationAsRead: (id: string) => void
  clearNotifications: () => void
  openModal: (modal: Omit<Modal, 'id'>) => string
  closeModal: (id: string) => void
  closeAllModals: () => void
  setGlobalLoading: (loading: boolean) => void
  setLoadingState: (key: string, loading: boolean) => void
  setBreadcrumbs: (breadcrumbs: Array<{ label: string; href?: string }>) => void
  setLanguage: (language: Language) => void
  setTimezone: (timezone: string) => void
}

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set, get) => ({
        // Theme & Appearance
        theme: 'system',
        fontSize: 'medium',
        reducedMotion: false,

        // Layout
        sidebarCollapsed: false,
        sidebarWidth: 280,
        headerHeight: 64,

        // Notifications
        notifications: [],

        // Modals
        modals: [],

        // Loading states
        globalLoading: false,
        loadingStates: {},

        // Navigation
        breadcrumbs: [],

        // Preferences
        language: 'pt-BR',
        timezone: 'America/Sao_Paulo',

        setTheme: (theme) => {
          set({ theme }, false, 'ui/setTheme')
        },

        setFontSize: (size) => {
          set({ fontSize: size }, false, 'ui/setFontSize')
        },

        setReducedMotion: (reduced) => {
          set({ reducedMotion: reduced }, false, 'ui/setReducedMotion')
        },

        toggleSidebar: () => {
          set(
            (state) => ({ sidebarCollapsed: !state.sidebarCollapsed }),
            false,
            'ui/toggleSidebar'
          )
        },

        setSidebarCollapsed: (collapsed) => {
          set({ sidebarCollapsed: collapsed }, false, 'ui/setSidebarCollapsed')
        },

        setSidebarWidth: (width) => {
          set({ sidebarWidth: width }, false, 'ui/setSidebarWidth')
        },

        setHeaderHeight: (height) => {
          set({ headerHeight: height }, false, 'ui/setHeaderHeight')
        },

        addNotification: (notificationData) => {
          const id = crypto.randomUUID()
          const notification: Notification = {
            id,
            createdAt: new Date(),
            isRead: false,
            ...notificationData,
          }

          set(
            (state) => ({
              notifications: [...state.notifications, notification],
            }),
            false,
            'ui/addNotification'
          )

          // Auto-remove notification after duration
          if (notification.duration) {
            setTimeout(() => {
              get().removeNotification(id)
            }, notification.duration)
          }

          return id
        },

        removeNotification: (id) => {
          set(
            (state) => ({
              notifications: state.notifications.filter((n) => n.id !== id),
            }),
            false,
            'ui/removeNotification'
          )
        },

        markNotificationAsRead: (id) => {
          set(
            (state) => ({
              notifications: state.notifications.map((n) =>
                n.id === id ? { ...n, isRead: true } : n
              ),
            }),
            false,
            'ui/markNotificationAsRead'
          )
        },

        clearNotifications: () => {
          set({ notifications: [] }, false, 'ui/clearNotifications')
        },

        openModal: (modalData) => {
          const id = crypto.randomUUID()
          const modal: Modal = {
            id,
            ...modalData,
          }

          set(
            (state) => ({
              modals: [...state.modals, modal],
            }),
            false,
            'ui/openModal'
          )

          return id
        },

        closeModal: (id) => {
          set(
            (state) => ({
              modals: state.modals.filter((m) => m.id !== id),
            }),
            false,
            'ui/closeModal'
          )
        },

        closeAllModals: () => {
          set({ modals: [] }, false, 'ui/closeAllModals')
        },

        setGlobalLoading: (loading) => {
          set({ globalLoading: loading }, false, 'ui/setGlobalLoading')
        },

        setLoadingState: (key, loading) => {
          set(
            (state) => ({
              loadingStates: {
                ...state.loadingStates,
                [key]: loading,
              },
            }),
            false,
            'ui/setLoadingState'
          )
        },

        setBreadcrumbs: (breadcrumbs) => {
          set({ breadcrumbs }, false, 'ui/setBreadcrumbs')
        },

        setLanguage: (language) => {
          set({ language }, false, 'ui/setLanguage')
        },

        setTimezone: (timezone) => {
          set({ timezone }, false, 'ui/setTimezone')
        },
      }),
      {
        name: 'ui-storage',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          theme: state.theme,
          fontSize: state.fontSize,
          reducedMotion: state.reducedMotion,
          sidebarCollapsed: state.sidebarCollapsed,
          sidebarWidth: state.sidebarWidth,
          language: state.language,
          timezone: state.timezone,
        }),
      }
    ),
    {
      name: 'ui-store',
    }
  )
)

// Selectors
export const useTheme = () => useUIStore((state) => state.theme)
export const useFontSize = () => useUIStore((state) => state.fontSize)
export const useReducedMotion = () => useUIStore((state) => state.reducedMotion)
export const useSidebarState = () =>
  useUIStore((state) => ({
    collapsed: state.sidebarCollapsed,
    width: state.sidebarWidth,
  }))
export const useNotifications = () => useUIStore((state) => state.notifications)
export const useUnreadNotifications = () =>
  useUIStore((state) => state.notifications.filter((n) => !n.isRead))
export const useModals = () => useUIStore((state) => state.modals)
export const useGlobalLoading = () => useUIStore((state) => state.globalLoading)
export const useLoadingState = (key: string) =>
  useUIStore((state) => state.loadingStates[key] || false)
export const useBreadcrumbs = () => useUIStore((state) => state.breadcrumbs)
export const useLanguage = () => useUIStore((state) => state.language)
export const useTimezone = () => useUIStore((state) => state.timezone)

// Actions
export const useUIActions = () =>
  useUIStore((state) => ({
    setTheme: state.setTheme,
    setFontSize: state.setFontSize,
    setReducedMotion: state.setReducedMotion,
    toggleSidebar: state.toggleSidebar,
    setSidebarCollapsed: state.setSidebarCollapsed,
    setSidebarWidth: state.setSidebarWidth,
    setHeaderHeight: state.setHeaderHeight,
    addNotification: state.addNotification,
    removeNotification: state.removeNotification,
    markNotificationAsRead: state.markNotificationAsRead,
    clearNotifications: state.clearNotifications,
    openModal: state.openModal,
    closeModal: state.closeModal,
    closeAllModals: state.closeAllModals,
    setGlobalLoading: state.setGlobalLoading,
    setLoadingState: state.setLoadingState,
    setBreadcrumbs: state.setBreadcrumbs,
    setLanguage: state.setLanguage,
    setTimezone: state.setTimezone,
  }))
