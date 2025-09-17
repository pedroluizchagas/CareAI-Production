import { useCallback, useEffect, useRef, useMemo, useState } from 'react'
import { useDebounce } from 'use-debounce'
import { Logger } from '../../domain/common/Logger'

const logger = Logger.getInstance()

// Hook for performance monitoring
export const usePerformanceMonitor = (componentName: string) => {
  const renderStart = useRef<number>()
  const renderCount = useRef<number>(0)
  const maxRenderTime = useRef<number>(0)
  const avgRenderTime = useRef<number>(0)
  const totalRenderTime = useRef<number>(0)

  useEffect(() => {
    renderStart.current = performance.now()
    renderCount.current += 1
  })

  useEffect(() => {
    if (renderStart.current) {
      const renderTime = performance.now() - renderStart.current
      totalRenderTime.current += renderTime
      avgRenderTime.current = totalRenderTime.current / renderCount.current

      if (renderTime > maxRenderTime.current) {
        maxRenderTime.current = renderTime
      }

      // Log slow renders
      if (renderTime > 16) {
        // 60fps threshold
        logger.warn('Slow render detected', {
          component: componentName,
          renderTime,
          renderCount: renderCount.current,
          avgRenderTime: avgRenderTime.current,
          maxRenderTime: maxRenderTime.current,
        })
      }

      // Log performance metrics every 100 renders
      if (renderCount.current % 100 === 0) {
        logger.info('Performance metrics', {
          component: componentName,
          renderCount: renderCount.current,
          avgRenderTime: avgRenderTime.current,
          maxRenderTime: maxRenderTime.current,
          totalRenderTime: totalRenderTime.current,
        })
      }
    }
  })

  return {
    renderCount: renderCount.current,
    avgRenderTime: avgRenderTime.current,
    maxRenderTime: maxRenderTime.current,
  }
}

// Hook for expensive computations with memoization
export const useExpensiveComputation = <T>(
  computeFn: () => T,
  deps: React.DependencyList,
  componentName?: string
) => {
  const computationStart = useRef<number>()
  const computationCount = useRef<number>(0)

  const result = useMemo(() => {
    computationStart.current = performance.now()
    computationCount.current += 1

    const result = computeFn()

    const computationTime = performance.now() - computationStart.current

    if (componentName && computationTime > 5) {
      logger.warn('Expensive computation detected', {
        component: componentName,
        computationTime,
        computationCount: computationCount.current,
      })
    }

    return result
  }, deps)

  return result
}

// Hook for debounced state updates
export const useDebouncedState = <T>(
  initialValue: T,
  delay: number = 300,
  componentName?: string
) => {
  const [value, setValue] = useState<T>(initialValue)
  const [debouncedValue] = useDebounce(value, delay)
  const updateCount = useRef<number>(0)

  const setDebouncedValue = useCallback(
    (newValue: T) => {
      updateCount.current += 1
      setValue(newValue)

      if (componentName) {
        logger.debug('Debounced value updated', {
          component: componentName,
          updateCount: updateCount.current,
          delay,
        })
      }
    },
    [delay, componentName]
  )

  return [debouncedValue, setDebouncedValue] as const
}

// Hook for intersection observer (lazy loading)
export const useIntersectionObserver = (
  ref: React.RefObject<Element>,
  options: IntersectionObserverInit = {},
  componentName?: string
) => {
  const [isIntersecting, setIsIntersecting] = useState(false)
  const [hasIntersected, setHasIntersected] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry?.isIntersecting || false)
        if (entry?.isIntersecting && !hasIntersected) {
          setHasIntersected(true)

          if (componentName) {
            logger.debug('Element intersected', {
              component: componentName,
              target: entry?.target?.tagName,
              intersectionRatio: entry?.intersectionRatio,
            })
          }
        }
      },
      {
        rootMargin: '50px',
        threshold: 0.1,
        ...options,
      }
    )

    observerRef.current.observe(element)

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [ref, options, hasIntersected, componentName])

  return { isIntersecting, hasIntersected }
}

// Hook for virtual scrolling
export const useVirtualScroll = <T>(
  items: T[],
  itemHeight: number,
  containerHeight: number,
  overscan: number = 3,
  componentName?: string
) => {
  const [scrollTop, setScrollTop] = useState(0)
  const [isScrolling, setIsScrolling] = useState(false)
  const scrollTimeout = useRef<NodeJS.Timeout>()

  const visibleRange = useMemo(() => {
    const start = Math.floor(scrollTop / itemHeight)
    const end = Math.min(
      start + Math.ceil(containerHeight / itemHeight) + overscan,
      items.length
    )
    const adjustedStart = Math.max(0, start - overscan)

    return { start: adjustedStart, end }
  }, [scrollTop, itemHeight, containerHeight, overscan, items.length])

  const visibleItems = useMemo(() => {
    const result = items
      .slice(visibleRange.start, visibleRange.end)
      .map((item, index) => ({
        item,
        index: visibleRange.start + index,
      }))

    if (componentName) {
      logger.debug('Virtual scroll updated', {
        component: componentName,
        visibleItems: result.length,
        totalItems: items.length,
        visibleRange,
      })
    }

    return result
  }, [items, visibleRange, componentName])

  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    const newScrollTop = event.currentTarget.scrollTop
    setScrollTop(newScrollTop)
    setIsScrolling(true)

    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current)
    }

    scrollTimeout.current = setTimeout(() => {
      setIsScrolling(false)
    }, 150)
  }, [])

  const totalHeight = items.length * itemHeight
  const offsetY = visibleRange.start * itemHeight

  return {
    visibleItems,
    totalHeight,
    offsetY,
    handleScroll,
    isScrolling,
  }
}

// Hook for image lazy loading
export const useImageLazyLoad = (
  src: string,
  options: {
    placeholder?: string
    threshold?: number
    rootMargin?: string
    onLoad?: () => void
    onError?: (error: Event) => void
  } = {}
) => {
  const [imageSrc, setImageSrc] = useState<string>(options.placeholder || '')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Event | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)

  const { hasIntersected } = useIntersectionObserver(
    imgRef,
    {
      threshold: options.threshold || 0.1,
      rootMargin: options.rootMargin || '50px',
    },
    'ImageLazyLoad'
  )

  useEffect(() => {
    if (hasIntersected && src) {
      const img = new Image()

      img.onload = () => {
        setImageSrc(src)
        setIsLoading(false)
        setError(null)
        options.onLoad?.()
      }

      img.onerror = (error) => {
        const errorEvent =
          error instanceof Event ? error : new Event(error as string)
        setError(errorEvent)
        setIsLoading(false)
        options.onError?.(errorEvent)
      }

      img.src = src
    }
  }, [hasIntersected, src, options])

  return {
    imageSrc,
    isLoading,
    error,
    imgRef,
  }
}

// Hook for component lazy loading
export const useComponentLazyLoad = <T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  fallback?: React.ComponentType,
  componentName?: string
) => {
  const [Component, setComponent] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const loadStartTime = useRef<number>()

  useEffect(() => {
    loadStartTime.current = performance.now()

    importFn()
      .then((module) => {
        const loadTime = performance.now() - (loadStartTime.current || 0)

        if (componentName) {
          logger.info('Component loaded', {
            component: componentName,
            loadTime,
          })
        }

        setComponent(() => module.default)
        setIsLoading(false)
      })
      .catch((error) => {
        if (componentName) {
          logger.error('Component load failed', {
            component: componentName,
            error: error.message,
          })
        }

        setError(error)
        setIsLoading(false)
      })
  }, [importFn, componentName])

  return {
    Component,
    isLoading,
    error,
    Fallback: fallback,
  }
}

// Hook for memory usage monitoring
export const useMemoryMonitor = (
  componentName: string,
  interval: number = 10000
) => {
  const [memoryInfo, setMemoryInfo] = useState<{
    usedJSHeapSize: number
    totalJSHeapSize: number
    jsHeapSizeLimit: number
  } | null>(null)

  useEffect(() => {
    if ('memory' in performance) {
      const checkMemory = () => {
        const memory = (performance as any).memory
        setMemoryInfo({
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit,
        })

        const memoryUsagePercent =
          (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100

        if (memoryUsagePercent > 70) {
          logger.warn('High memory usage detected', {
            component: componentName,
            memoryUsagePercent,
            usedJSHeapSize: memory.usedJSHeapSize,
            totalJSHeapSize: memory.totalJSHeapSize,
            jsHeapSizeLimit: memory.jsHeapSizeLimit,
          })
        }
      }

      checkMemory()
      const intervalId = setInterval(checkMemory, interval)

      return () => clearInterval(intervalId)
    }
  }, [componentName, interval])

  return memoryInfo
}

// Custom hook for throttled function calls
export const useThrottle = <T extends (...args: any[]) => any>(
  func: T,
  delay: number,
  componentName?: string
) => {
  const lastCall = useRef<number>(0)
  const callCount = useRef<number>(0)

  const throttledFunc = useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now()
      if (now - lastCall.current >= delay) {
        lastCall.current = now
        callCount.current += 1

        if (componentName) {
          logger.debug('Throttled function called', {
            component: componentName,
            callCount: callCount.current,
            delay,
          })
        }

        return func(...args)
      }
    },
    [func, delay, componentName]
  )

  return throttledFunc
}
