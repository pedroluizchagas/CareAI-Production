'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { cn } from '../../../utils/cn'

// Animation types
export type EasingFunction =
  | 'ease'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'linear'
export type AnimationDirection =
  | 'normal'
  | 'reverse'
  | 'alternate'
  | 'alternate-reverse'
export type AnimationFillMode = 'none' | 'forwards' | 'backwards' | 'both'

export interface AnimationConfig {
  duration?: number
  delay?: number
  easing?: EasingFunction
  direction?: AnimationDirection
  fillMode?: AnimationFillMode
  iterations?: number | 'infinite'
}

export interface TransitionConfig {
  duration?: number
  delay?: number
  easing?: EasingFunction
  property?: string
}

export interface AnimationProps {
  initial?: Record<string, any>
  animate?: Record<string, any>
  exit?: Record<string, any>
  transition?: TransitionConfig
  className?: string
  children?: React.ReactNode
  as?: keyof JSX.IntrinsicElements
  onAnimationComplete?: () => void
  onAnimationStart?: () => void
}

export interface AnimatePresenceProps {
  children: React.ReactNode
  exitBeforeEnter?: boolean
}

// CSS Animation utilities
export const animationUtils = {
  // Fade animations
  fadeIn: (config?: AnimationConfig) => ({
    animationName: 'fadeIn',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  fadeOut: (config?: AnimationConfig) => ({
    animationName: 'fadeOut',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  // Slide animations
  slideInUp: (config?: AnimationConfig) => ({
    animationName: 'slideInUp',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  slideInDown: (config?: AnimationConfig) => ({
    animationName: 'slideInDown',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  slideInLeft: (config?: AnimationConfig) => ({
    animationName: 'slideInLeft',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  slideInRight: (config?: AnimationConfig) => ({
    animationName: 'slideInRight',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  // Scale animations
  scaleIn: (config?: AnimationConfig) => ({
    animationName: 'scaleIn',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  scaleOut: (config?: AnimationConfig) => ({
    animationName: 'scaleOut',
    animationDuration: `${config?.duration || 300}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  // Bounce animations
  bounceIn: (config?: AnimationConfig) => ({
    animationName: 'bounceIn',
    animationDuration: `${config?.duration || 600}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction:
      config?.easing || 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 1,
  }),

  // Pulse animation
  pulse: (config?: AnimationConfig) => ({
    animationName: 'pulse',
    animationDuration: `${config?.duration || 1000}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'ease-in-out',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 'infinite',
  }),

  // Spin animation
  spin: (config?: AnimationConfig) => ({
    animationName: 'spin',
    animationDuration: `${config?.duration || 1000}ms`,
    animationDelay: `${config?.delay || 0}ms`,
    animationTimingFunction: config?.easing || 'linear',
    animationFillMode: config?.fillMode || 'both',
    animationIterationCount: config?.iterations || 'infinite',
  }),

  // Hover animations
  hoverScale: (scale = 1.05) => ({
    transition: 'transform 0.2s ease-in-out',
    ':hover': {
      transform: `scale(${scale})`,
    },
  }),

  hoverLift: (distance = 4) => ({
    transition: 'transform 0.2s ease-in-out',
    ':hover': {
      transform: `translateY(-${distance}px)`,
    },
  }),
}

// Custom hook for handling animations
export const useAnimation = (
  animationName: string,
  config?: AnimationConfig
) => {
  const [isAnimating, setIsAnimating] = useState(false)
  const [hasCompleted, setHasCompleted] = useState(false)
  const elementRef = useRef<HTMLElement>(null)

  const play = useCallback(() => {
    if (elementRef.current) {
      setIsAnimating(true)
      setHasCompleted(false)

      const element = elementRef.current
      const animationStyle = animationUtils[
        animationName as keyof typeof animationUtils
      ]?.(config as any)

      if (animationStyle) {
        Object.assign(element.style, animationStyle)
      }
    }
  }, [animationName, config])

  const stop = useCallback(() => {
    if (elementRef.current) {
      setIsAnimating(false)
      elementRef.current.style.animation = 'none'
    }
  }, [])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const handleAnimationEnd = () => {
      setIsAnimating(false)
      setHasCompleted(true)
    }

    element.addEventListener('animationend', handleAnimationEnd)
    return () => element.removeEventListener('animationend', handleAnimationEnd)
  }, [])

  return {
    ref: elementRef,
    isAnimating,
    hasCompleted,
    play,
    stop,
  }
}

// Intersection Observer hook for scroll animations
export const useInViewAnimation = (
  animationName: string,
  config?: AnimationConfig & { threshold?: number; rootMargin?: string }
) => {
  const [isInView, setIsInView] = useState(false)
  const elementRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsInView(true)
          // Use config directly with type assertion to avoid complex type conflicts
          const animationStyle = animationUtils[
            animationName as keyof typeof animationUtils
          ]?.(config as any)
          if (animationStyle) {
            Object.assign(element.style, animationStyle)
          }
        }
      },
      {
        threshold: config?.threshold || 0.1,
        rootMargin: config?.rootMargin || '0px',
      }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [animationName, config])

  return {
    ref: elementRef,
    isInView,
  }
}

// Animated components
export const AnimatedDiv = React.forwardRef<HTMLDivElement, AnimationProps>(
  (
    {
      initial,
      animate,
      exit,
      transition,
      className,
      children,
      onAnimationComplete,
      onAnimationStart,
      ...props
    },
    ref
  ) => {
    const [isVisible, setIsVisible] = useState(true)
    const [animationState, setAnimationState] = useState<
      'initial' | 'animate' | 'exit'
    >('initial')
    const internalRef = useRef<HTMLDivElement>(null)
    const elementRef = ref || internalRef

    useEffect(() => {
      if (animate && animationState === 'initial') {
        setAnimationState('animate')
        onAnimationStart?.()
      }
    }, [animate, animationState, onAnimationStart])

    useEffect(() => {
      const element = (elementRef as React.RefObject<HTMLDivElement>).current
      if (!element) return

      const handleAnimationEnd = () => {
        if (animationState === 'exit') {
          setIsVisible(false)
        }
        onAnimationComplete?.()
      }

      element.addEventListener('animationend', handleAnimationEnd)
      return () =>
        element.removeEventListener('animationend', handleAnimationEnd)
    }, [animationState, onAnimationComplete, elementRef])

    if (!isVisible) return null

    return (
      <div
        ref={elementRef}
        className={cn('animated-element', className)}
        style={{
          ...initial,
          ...(animationState === 'animate' && animate),
          ...(animationState === 'exit' && exit),
          transition: transition
            ? `all ${transition.duration || 300}ms ${transition.easing || 'ease-out'}`
            : undefined,
        }}
        {...props}
      >
        {children}
      </div>
    )
  }
)

AnimatedDiv.displayName = 'AnimatedDiv'

// Similar components for other elements
export const AnimatedSpan = React.forwardRef<
  HTMLSpanElement,
  AnimationProps & React.HTMLAttributes<HTMLSpanElement>
>(
  (
    { initial, animate, exit, transition, className, children, ...props },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn('animated-element', className)}
        style={{
          ...initial,
          ...animate,
          transition: transition
            ? `all ${transition.duration || 300}ms ${transition.easing || 'ease-out'}`
            : undefined,
        }}
        {...props}
      >
        {children}
      </span>
    )
  }
)

AnimatedSpan.displayName = 'AnimatedSpan'

export const AnimatedButton = React.forwardRef<
  HTMLButtonElement,
  AnimationProps & React.ButtonHTMLAttributes<HTMLButtonElement>
>(
  (
    { initial, animate, exit, transition, className, children, ...props },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn('animated-element', className)}
        style={{
          ...initial,
          ...animate,
          transition: transition
            ? `all ${transition.duration || 300}ms ${transition.easing || 'ease-out'}`
            : undefined,
        }}
        {...props}
      >
        {children}
      </button>
    )
  }
)

AnimatedButton.displayName = 'AnimatedButton'

export const AnimatedSection = React.forwardRef<
  HTMLElement,
  AnimationProps & React.HTMLAttributes<HTMLElement>
>(
  (
    { initial, animate, exit, transition, className, children, ...props },
    ref
  ) => {
    return (
      <section
        ref={ref}
        className={cn('animated-element', className)}
        style={{
          ...initial,
          ...animate,
          transition: transition
            ? `all ${transition.duration || 300}ms ${transition.easing || 'ease-out'}`
            : undefined,
        }}
        {...props}
      >
        {children}
      </section>
    )
  }
)

AnimatedSection.displayName = 'AnimatedSection'

export const AnimatedHeader = React.forwardRef<
  HTMLElement,
  AnimationProps & React.HTMLAttributes<HTMLElement>
>(
  (
    { initial, animate, exit, transition, className, children, ...props },
    ref
  ) => {
    return (
      <header
        ref={ref}
        className={cn('animated-element', className)}
        style={{
          ...initial,
          ...animate,
          transition: transition
            ? `all ${transition.duration || 300}ms ${transition.easing || 'ease-out'}`
            : undefined,
        }}
        {...props}
      >
        {children}
      </header>
    )
  }
)

AnimatedHeader.displayName = 'AnimatedHeader'

// AnimatePresence component for handling enter/exit animations
export const AnimatePresence: React.FC<AnimatePresenceProps> = ({
  children,
}) => {
  const [childrenList, setChildrenList] = useState<React.ReactNode[]>([])
  const [exitingChildren, setExitingChildren] = useState<React.ReactNode[]>([])

  useEffect(() => {
    const newChildren = React.Children.toArray(children)
    const currentChildren = React.Children.toArray(childrenList)

    // Find children that are exiting
    const exitingChildrenList = currentChildren.filter(
      (child) => !newChildren.includes(child)
    )

    setExitingChildren(exitingChildrenList)
    setChildrenList(newChildren)
  }, [children, childrenList])

  return (
    <>
      {childrenList.map((child, index) => (
        <div key={index} className="animate-presence-child">
          {child}
        </div>
      ))}
      {exitingChildren.map((child, index) => (
        <div key={`exiting-${index}`} className="animate-presence-exiting">
          {child}
        </div>
      ))}
    </>
  )
}

// Transition utilities
export const transitionUtils = {
  spring: (stiffness = 300) => ({
    transition: `all ${60 / stiffness}s cubic-bezier(0.25, 0.46, 0.45, 0.94)`,
  }),

  easeInOut: (duration = 300) => ({
    transition: `all ${duration}ms ease-in-out`,
  }),

  bouncy: (duration = 600) => ({
    transition: `all ${duration}ms cubic-bezier(0.68, -0.55, 0.265, 1.55)`,
  }),
}

// Animation variants system
export const variants = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },

  slideUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  },

  slideDown: {
    initial: { opacity: 0, y: -20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 20 },
  },

  slideLeft: {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  },

  slideRight: {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 20 },
  },

  scaleIn: {
    initial: { opacity: 0, scale: 0.8 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.8 },
  },

  scaleOut: {
    initial: { opacity: 1, scale: 1 },
    animate: { opacity: 0, scale: 1.2 },
    exit: { opacity: 0, scale: 0.8 },
  },
}

// Export everything
export { AnimatedDiv as motion }
