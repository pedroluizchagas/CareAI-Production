'use client'

import React from 'react'
import { cn } from '../../../utils/cn'
import {
  textVariants,
  type TextVariant,
} from '../../../design-system/tokens/typography'

export interface TextProps {
  /** Content to be displayed */
  children: React.ReactNode
  /** Semantic text variant */
  variant?: TextVariant
  /** Text color theme */
  color?:
    | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'inverse'
    | 'disabled'
    | 'success'
    | 'warning'
    | 'error'
    | 'info'
    | 'brand'
    | 'gradient-cosmic'
    | 'gradient-aurora'
    | 'gradient-sunset'
  /** Text alignment */
  align?: 'left' | 'center' | 'right' | 'justify'
  /** HTML element to render */
  as?:
    | 'span'
    | 'p'
    | 'div'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'code'
    | 'pre'
  /** Whether text should be truncated */
  truncate?: boolean
  /** Maximum number of lines before truncation */
  lineClamp?: number
  /** Add glow effect */
  glow?: boolean
  /** Make text selectable (default: true) */
  selectable?: boolean
  /** Additional CSS classes */
  className?: string
}

const colorClasses = {
  // Primary text colors
  primary: 'text-dark-600',
  secondary: 'text-dark-500',
  tertiary: 'text-dark-400',
  inverse: 'text-dark-50',
  disabled: 'text-dark-300',

  // Semantic colors
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  error: 'text-red-400',
  info: 'text-blue-400',
  brand: 'text-brand-400',

  // Gradient text effects
  'gradient-cosmic':
    'bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent',
  'gradient-aurora':
    'bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent',
  'gradient-sunset':
    'bg-gradient-to-r from-orange-400 via-pink-400 to-rose-400 bg-clip-text text-transparent',
} as const

const glowClasses = {
  primary: 'drop-shadow-[0_0_8px_rgba(212,212,216,0.3)]',
  secondary: 'drop-shadow-[0_0_8px_rgba(161,161,170,0.3)]',
  success: 'drop-shadow-[0_0_12px_rgba(16,185,129,0.4)]',
  warning: 'drop-shadow-[0_0_12px_rgba(245,158,11,0.4)]',
  error: 'drop-shadow-[0_0_12px_rgba(239,68,68,0.4)]',
  info: 'drop-shadow-[0_0_12px_rgba(59,130,246,0.4)]',
  brand: 'drop-shadow-[0_0_12px_rgba(124,58,237,0.4)]',
  'gradient-cosmic': 'drop-shadow-[0_0_16px_rgba(139,92,246,0.5)]',
  'gradient-aurora': 'drop-shadow-[0_0_16px_rgba(6,182,212,0.5)]',
  'gradient-sunset': 'drop-shadow-[0_0_16px_rgba(251,113,133,0.5)]',
  tertiary: 'drop-shadow-[0_0_8px_rgba(113,113,122,0.3)]',
  inverse: 'drop-shadow-[0_0_8px_rgba(24,24,27,0.8)]',
  disabled: 'drop-shadow-[0_0_6px_rgba(82,82,91,0.2)]',
} as const

const alignClasses = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  justify: 'text-justify',
} as const

/**
 * Text component - Atomic level component for all text rendering
 *
 * @example
 * ```tsx
 * <Text variant="heading-1" color="primary">Title</Text>
 * <Text variant="body-medium" color="secondary">Description</Text>
 * <Text as="p" truncate>Long text that will be truncated...</Text>
 * ```
 */
export const Text: React.FC<TextProps> = ({
  children,
  variant = 'body-medium',
  color = 'primary',
  align = 'left',
  as = 'span',
  truncate = false,
  lineClamp,
  glow = false,
  selectable = true,
  className,
}) => {
  const Component = as

  // Safely get variant config with proper type checking
  const variantConfig =
    variant in textVariants
      ? textVariants[variant as keyof typeof textVariants]
      : null

  // Defensive check for variantConfig
  if (!variantConfig) {
    console.error(`Invalid text variant: ${variant}`)
    return <Component className={className}>{children}</Component>
  }

  // Get base font family for the component
  const getFontFamily = () => {
    if (!variantConfig.fontFamily) return 'font-sans'

    // Check if fontFamily contains monospace fonts
    if (
      variantConfig.fontFamily.includes('mono') ||
      variantConfig.fontFamily.includes('Consolas')
    ) {
      return 'font-mono'
    }

    // Check if fontFamily contains serif fonts
    if (
      variantConfig.fontFamily.includes('serif') ||
      variantConfig.fontFamily.includes('Georgia')
    ) {
      return 'font-serif'
    }

    // Default to sans-serif
    return 'font-sans'
  }

  // Convert variant config to Tailwind classes
  const getVariantClasses = () => {
    const classes = []

    // Font size mapping
    const sizeMap: Record<string, string> = {
      '0.6875rem': 'text-xs',
      '0.75rem': 'text-xs',
      '0.875rem': 'text-sm',
      '1rem': 'text-base',
      '1.125rem': 'text-lg',
      '1.25rem': 'text-xl',
      '1.5rem': 'text-2xl',
      '1.875rem': 'text-3xl',
      '2.25rem': 'text-4xl',
      '3rem': 'text-5xl',
      '3.75rem': 'text-6xl',
      '4.5rem': 'text-7xl',
    }

    // Font weight mapping
    const weightMap: Record<string, string> = {
      '400': 'font-normal',
      '500': 'font-medium',
      '600': 'font-semibold',
      '700': 'font-bold',
      '800': 'font-extrabold',
    }

    // Line height mapping
    const lineHeightMap: Record<string, string> = {
      '0.875rem': 'leading-3',
      '1rem': 'leading-4',
      '1.25rem': 'leading-5',
      '1.5rem': 'leading-6',
      '1.75rem': 'leading-7',
      '2rem': 'leading-8',
      '2.25rem': 'leading-9',
      '2.5rem': 'leading-10',
      '1': 'leading-none',
      '1.1': 'leading-tight',
    }

    // Letter spacing mapping
    const spacingMap: Record<string, string> = {
      '-0.05em': 'tracking-tighter',
      '-0.025em': 'tracking-tight',
      '0': 'tracking-normal',
      '0.025em': 'tracking-wide',
    }

    classes.push(sizeMap[variantConfig.fontSize] || 'text-base')
    classes.push(weightMap[variantConfig.fontWeight] || 'font-normal')
    classes.push(lineHeightMap[variantConfig.lineHeight] || 'leading-normal')
    classes.push(spacingMap[variantConfig.letterSpacing] || 'tracking-normal')

    return classes
  }

  const classes = cn(
    // Base styles
    getFontFamily(),
    'antialiased',

    // Variant styles
    getVariantClasses(),

    // Color
    colorClasses[color],

    // Alignment
    alignClasses[align],

    // Truncation
    truncate && 'truncate',
    lineClamp && [
      'overflow-hidden',
      'display: -webkit-box',
      '-webkit-box-orient: vertical',
      `line-clamp-${lineClamp}`,
    ],

    // Glow effect
    glow && glowClasses[color],

    // Text selection
    !selectable && 'select-none',
    selectable && 'select-text',

    // Enhanced rendering
    'subpixel-antialiased',

    // Special styling for gradient text
    color.startsWith('gradient-') && [
      'bg-clip-text',
      'text-transparent',
      'leading-normal', // Prevent clipping
    ],
    className
  )

  return <Component className={classes}>{children}</Component>
}

Text.displayName = 'Text'
