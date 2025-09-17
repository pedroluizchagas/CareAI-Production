// Performance Hooks
export {
  usePerformanceMonitor,
  useExpensiveComputation,
  useDebouncedState,
  useIntersectionObserver,
  useVirtualScroll,
  useImageLazyLoad,
  useComponentLazyLoad,
  useMemoryMonitor,
  useThrottle,
} from './usePerformance'

// Accessibility Hooks
export {
  useKeyboardNavigation,
  useFocusManagement,
  useFocusTrap,
  useScreenReaderAnnouncement,
  useSkipLinks,
  useReducedMotion,
  useHighContrast,
  useAriaLive,
  useColorContrast,
  useResponsiveTextSize,
} from './useAccessibility'

// Re-export commonly used types
export type {} from // Add types here if needed in the future
'./usePerformance'
