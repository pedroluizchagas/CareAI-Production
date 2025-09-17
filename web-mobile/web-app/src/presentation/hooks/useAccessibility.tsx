import { useEffect, useRef, useState, useCallback } from 'react'
import { Logger } from '../../domain/common/Logger'

const logger = Logger.getInstance()

// Hook for keyboard navigation
export const useKeyboardNavigation = (
  enableArrows: boolean = true,
  enableHomeEnd: boolean = true,
  onNavigate?: (
    direction: 'up' | 'down' | 'left' | 'right' | 'home' | 'end'
  ) => void
) => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enableArrows && !enableHomeEnd) return

      const { key, target } = event
      const isInteractiveElement =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      if (isInteractiveElement) return

      switch (key) {
        case 'ArrowUp':
          if (enableArrows) {
            event.preventDefault()
            onNavigate?.('up')
          }
          break
        case 'ArrowDown':
          if (enableArrows) {
            event.preventDefault()
            onNavigate?.('down')
          }
          break
        case 'ArrowLeft':
          if (enableArrows) {
            event.preventDefault()
            onNavigate?.('left')
          }
          break
        case 'ArrowRight':
          if (enableArrows) {
            event.preventDefault()
            onNavigate?.('right')
          }
          break
        case 'Home':
          if (enableHomeEnd) {
            event.preventDefault()
            onNavigate?.('home')
          }
          break
        case 'End':
          if (enableHomeEnd) {
            event.preventDefault()
            onNavigate?.('end')
          }
          break
      }
    },
    [enableArrows, enableHomeEnd, onNavigate]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

// Hook for focus management
export const useFocusManagement = (
  containerRef: React.RefObject<HTMLElement>
) => {
  const [focusedIndex, setFocusedIndex] = useState<number>(-1)
  const [focusableElements, setFocusableElements] = useState<HTMLElement[]>([])

  const updateFocusableElements = useCallback(() => {
    if (!containerRef.current) return

    const elements = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button, input, textarea, select, details, [tabindex]:not([tabindex="-1"])'
      )
    ).filter(
      (el) => !el.hasAttribute('disabled') && !el.getAttribute('aria-hidden')
    )

    setFocusableElements(elements)
  }, [containerRef])

  const focusElement = useCallback(
    (index: number) => {
      if (index >= 0 && index < focusableElements.length) {
        focusableElements[index]?.focus()
        setFocusedIndex(index)
      }
    },
    [focusableElements]
  )

  const focusNext = useCallback(() => {
    const nextIndex = (focusedIndex + 1) % focusableElements.length
    focusElement(nextIndex)
  }, [focusedIndex, focusableElements.length, focusElement])

  const focusPrevious = useCallback(() => {
    const prevIndex =
      focusedIndex <= 0 ? focusableElements.length - 1 : focusedIndex - 1
    focusElement(prevIndex)
  }, [focusedIndex, focusableElements.length, focusElement])

  const focusFirst = useCallback(() => {
    focusElement(0)
  }, [focusElement])

  const focusLast = useCallback(() => {
    focusElement(focusableElements.length - 1)
  }, [focusElement, focusableElements.length])

  useEffect(() => {
    updateFocusableElements()
  }, [updateFocusableElements])

  useEffect(() => {
    const handleFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement
      const index = focusableElements.indexOf(target)
      if (index !== -1) {
        setFocusedIndex(index)
      }
    }

    focusableElements.forEach((element) => {
      element.addEventListener('focus', handleFocus)
    })

    return () => {
      focusableElements.forEach((element) => {
        element.removeEventListener('focus', handleFocus)
      })
    }
  }, [focusableElements])

  return {
    focusedIndex,
    focusableElements,
    focusNext,
    focusPrevious,
    focusFirst,
    focusLast,
    focusElement,
    updateFocusableElements,
  }
}

// Hook for focus trap (useful for modals)
export const useFocusTrap = (
  isActive: boolean,
  containerRef: React.RefObject<HTMLElement>,
  initialFocusRef?: React.RefObject<HTMLElement>
) => {
  const { focusableElements, focusFirst, focusLast } =
    useFocusManagement(containerRef)
  const lastFocusedElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!isActive) return

    // Store the currently focused element
    lastFocusedElement.current = document.activeElement as HTMLElement

    // Focus the initial element or the first focusable element
    if (initialFocusRef?.current) {
      initialFocusRef.current.focus()
    } else {
      focusFirst()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        if (focusableElements.length === 0) {
          event.preventDefault()
          return
        }

        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]
        const activeElement = document.activeElement

        if (event.shiftKey) {
          // Shift + Tab
          if (activeElement === firstElement) {
            event.preventDefault()
            lastElement?.focus()
          }
        } else {
          // Tab
          if (activeElement === lastElement) {
            event.preventDefault()
            firstElement?.focus()
          }
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      // Restore focus to the previously focused element
      if (lastFocusedElement.current) {
        lastFocusedElement.current.focus()
      }
    }
  }, [isActive, focusableElements, focusFirst, focusLast, initialFocusRef])
}

// Hook for screen reader announcements
export const useScreenReaderAnnouncement = () => {
  const [announcement, setAnnouncement] = useState<string>('')
  const announcementRef = useRef<HTMLDivElement>(null)

  const announce = useCallback(
    (message: string, priority: 'polite' | 'assertive' = 'polite') => {
      setAnnouncement(message)

      logger.debug('Screen reader announcement', {
        component: 'useScreenReaderAnnouncement',
        message,
        priority,
      })

      // Clear the announcement after a short delay to ensure it's read
      setTimeout(() => {
        setAnnouncement('')
      }, 1000)
    },
    []
  )

  const AnnouncementRegion = useCallback(
    () => (
      <div
        ref={announcementRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        role="status"
      >
        {announcement}
      </div>
    ),
    [announcement]
  )

  return { announce, AnnouncementRegion }
}

// Hook for skip links
export const useSkipLinks = (
  skipTargets: Array<{ id: string; label: string }>
) => {
  const [isVisible, setIsVisible] = useState(false)
  const skipLinksRef = useRef<HTMLDivElement>(null)

  const handleFocus = useCallback(() => {
    setIsVisible(true)
  }, [])

  const handleBlur = useCallback(() => {
    setIsVisible(false)
  }, [])

  const SkipLinks = useCallback(
    () => (
      <div
        ref={skipLinksRef}
        className={`fixed top-0 left-0 z-50 ${
          isVisible ? 'translate-y-0' : '-translate-y-full'
        } transition-transform duration-200`}
      >
        <div className="flex gap-2 p-4 bg-background border-b shadow-md">
          {skipTargets.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="px-3 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 focus:ring-2 focus:ring-ring focus:ring-offset-2"
              onFocus={handleFocus}
              onBlur={handleBlur}
            >
              {label}
            </a>
          ))}
        </div>
      </div>
    ),
    [skipTargets, isVisible, handleFocus, handleBlur]
  )

  return { SkipLinks }
}

// Hook for reduced motion preference
export const useReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return prefersReducedMotion
}

// Hook for high contrast mode
export const useHighContrast = () => {
  const [prefersHighContrast, setPrefersHighContrast] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)')
    setPrefersHighContrast(mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersHighContrast(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  return prefersHighContrast
}

// Hook for aria live regions
export const useAriaLive = (politeness: 'polite' | 'assertive' = 'polite') => {
  const [message, setMessage] = useState<string>('')
  const regionRef = useRef<HTMLDivElement>(null)

  const announce = useCallback(
    (text: string) => {
      setMessage(text)

      logger.debug('ARIA live announcement', {
        component: 'useAriaLive',
        message: text,
        politeness,
      })

      // Clear after announcement
      setTimeout(() => {
        setMessage('')
      }, 1000)
    },
    [politeness]
  )

  const AriaLiveRegion = useCallback(
    () => (
      <div
        ref={regionRef}
        aria-live={politeness}
        aria-atomic="true"
        className="sr-only"
      >
        {message}
      </div>
    ),
    [message, politeness]
  )

  return { announce, AriaLiveRegion }
}

// Hook for color contrast validation
export const useColorContrast = () => {
  const calculateContrast = useCallback(
    (color1: string, color2: string): number => {
      const rgb1 = hexToRgb(color1)
      const rgb2 = hexToRgb(color2)

      if (!rgb1 || !rgb2) return 0

      const luminance1 = calculateLuminance(rgb1.r, rgb1.g, rgb1.b)
      const luminance2 = calculateLuminance(rgb2.r, rgb2.g, rgb2.b)

      const brightest = Math.max(luminance1, luminance2)
      const darkest = Math.min(luminance1, luminance2)

      return (brightest + 0.05) / (darkest + 0.05)
    },
    []
  )

  const validateContrast = useCallback(
    (
      foreground: string,
      background: string,
      level: 'AA' | 'AAA' = 'AA',
      size: 'normal' | 'large' = 'normal'
    ): { isValid: boolean; ratio: number; required: number } => {
      const ratio = calculateContrast(foreground, background)
      let required = 4.5

      if (level === 'AAA') {
        required = size === 'large' ? 4.5 : 7
      } else if (level === 'AA') {
        required = size === 'large' ? 3 : 4.5
      }

      return {
        isValid: ratio >= required,
        ratio,
        required,
      }
    },
    [calculateContrast]
  )

  return { calculateContrast, validateContrast }
}

// Utility functions
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1] || '0', 16),
        g: parseInt(result[2] || '0', 16),
        b: parseInt(result[3] || '0', 16),
      }
    : null
}

const calculateLuminance = (r: number, g: number, b: number): number => {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * (rs || 0) + 0.7152 * (gs || 0) + 0.0722 * (bs || 0)
}

// Hook for responsive text size
export const useResponsiveTextSize = (
  breakpoints: Record<string, number> = {}
) => {
  const [fontSize, setFontSize] = useState<string>('1rem')
  const defaultBreakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
    ...breakpoints,
  }

  useEffect(() => {
    const updateFontSize = () => {
      const width = window.innerWidth

      if (width >= defaultBreakpoints['2xl']) {
        setFontSize('1.125rem') // 18px
      } else if (width >= defaultBreakpoints.xl) {
        setFontSize('1.125rem') // 18px
      } else if (width >= defaultBreakpoints.lg) {
        setFontSize('1rem') // 16px
      } else if (width >= defaultBreakpoints.md) {
        setFontSize('1rem') // 16px
      } else {
        setFontSize('0.875rem') // 14px
      }
    }

    updateFontSize()
    window.addEventListener('resize', updateFontSize)
    return () => window.removeEventListener('resize', updateFontSize)
  }, [defaultBreakpoints])

  return fontSize
}
