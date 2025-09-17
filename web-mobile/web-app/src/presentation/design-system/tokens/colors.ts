/**
 * Design System - Color Tokens
 *
 * Centralized color system with semantic naming, accessibility support,
 * and theme variants. Follows BigTech design system patterns.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

// Base color palette
export const BaseColors = {
  // Brand Colors
  brand: {
    50: '#f0f0ff',
    100: '#e5e5ff',
    200: '#ccccff',
    300: '#a3a3ff',
    400: '#7c7cff',
    500: '#7c3aed', // Primary brand
    600: '#6d28d9',
    700: '#5b21b6',
    800: '#4c1d95',
    900: '#3c1361',
    950: '#2a0845',
  },

  // Neutral Colors
  neutral: {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
    950: '#0a0a0a',
  },

  // Dark palette for dark theme
  dark: {
    50: '#18181b',
    100: '#27272a',
    200: '#3f3f46',
    300: '#52525b',
    400: '#71717a',
    500: '#a1a1aa',
    600: '#d4d4d8',
    700: '#e4e4e7',
    800: '#f4f4f5',
    900: '#fafafa',
    950: '#ffffff',
  },

  // Semantic Colors
  success: {
    50: '#ecfdf5',
    100: '#d1fae5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981', // Primary success
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b',
  },

  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b', // Primary warning
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  },

  error: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444', // Primary error
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },

  info: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6', // Primary info
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },

  // Gradient colors
  gradient: {
    cosmic: {
      from: '#667eea',
      to: '#764ba2',
    },
    aurora: {
      from: '#00c9ff',
      to: '#92fe9d',
    },
    sunset: {
      from: '#fa709a',
      to: '#fee140',
    },
    ocean: {
      from: '#2196f3',
      to: '#21cbf3',
    },
    neon: {
      from: '#00d4ff',
      to: '#5200ff',
    },
  },
} as const

// Semantic color mapping
export const SemanticColors = {
  // Text colors
  text: {
    primary: BaseColors.dark[600],
    secondary: BaseColors.dark[500],
    tertiary: BaseColors.dark[400],
    inverse: BaseColors.dark[50],
    disabled: BaseColors.dark[300],
    onBrand: BaseColors.dark[50],
    onSuccess: BaseColors.success[50],
    onWarning: BaseColors.warning[50],
    onError: BaseColors.error[50],
    onInfo: BaseColors.info[50],
  },

  // Background colors
  background: {
    primary: BaseColors.dark[50],
    secondary: BaseColors.dark[100],
    tertiary: BaseColors.dark[200],
    inverse: BaseColors.dark[600],
    elevated: BaseColors.dark[50],
    overlay: 'rgba(0, 0, 0, 0.5)',
    disabled: BaseColors.dark[100],
  },

  // Border colors
  border: {
    primary: BaseColors.dark[200],
    secondary: BaseColors.dark[300],
    tertiary: BaseColors.dark[400],
    inverse: BaseColors.dark[600],
    disabled: BaseColors.dark[200],
    focus: BaseColors.brand[500],
    error: BaseColors.error[500],
    success: BaseColors.success[500],
    warning: BaseColors.warning[500],
  },

  // Interactive colors
  interactive: {
    primary: BaseColors.brand[500],
    primaryHover: BaseColors.brand[600],
    primaryActive: BaseColors.brand[700],
    primaryDisabled: BaseColors.dark[300],

    secondary: BaseColors.dark[200],
    secondaryHover: BaseColors.dark[300],
    secondaryActive: BaseColors.dark[400],
    secondaryDisabled: BaseColors.dark[100],

    tertiary: 'transparent',
    tertiaryHover: BaseColors.dark[100],
    tertiaryActive: BaseColors.dark[200],
    tertiaryDisabled: 'transparent',
  },

  // Status colors
  status: {
    success: BaseColors.success[500],
    successLight: BaseColors.success[100],
    successDark: BaseColors.success[700],

    warning: BaseColors.warning[500],
    warningLight: BaseColors.warning[100],
    warningDark: BaseColors.warning[700],

    error: BaseColors.error[500],
    errorLight: BaseColors.error[100],
    errorDark: BaseColors.error[700],

    info: BaseColors.info[500],
    infoLight: BaseColors.info[100],
    infoDark: BaseColors.info[700],
  },
} as const

// Color utility functions
export const colorUtils = {
  /**
   * Get color with opacity
   */
  withOpacity: (color: string, opacity: number): string => {
    // If it's a hex color, convert to rgba
    if (color.startsWith('#')) {
      const hex = color.slice(1)
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      return `rgba(${r}, ${g}, ${b}, ${opacity})`
    }

    // If it's already rgba, replace opacity
    if (color.startsWith('rgba')) {
      return color.replace(/[\d.]+\)$/, `${opacity})`)
    }

    // If it's rgb, convert to rgba
    if (color.startsWith('rgb')) {
      return color.replace('rgb', 'rgba').replace(')', `, ${opacity})`)
    }

    return color
  },

  /**
   * Get contrast color (white or black) for a given background
   */
  getContrastColor: (backgroundColor: string): string => {
    // Simple contrast calculation - in production use more sophisticated algorithm
    const darkColors = [
      BaseColors.dark[50],
      BaseColors.dark[100],
      BaseColors.dark[200],
      BaseColors.brand[700],
      BaseColors.brand[800],
      BaseColors.brand[900],
    ]

    return darkColors.includes(backgroundColor as (typeof darkColors)[number])
      ? BaseColors.dark[600]
      : BaseColors.dark[50]
  },

  /**
   * Generate gradient CSS
   */
  gradient: (direction: string, ...colors: string[]): string => {
    return `linear-gradient(${direction}, ${colors.join(', ')})`
  },

  /**
   * Generate glass effect
   */
  glass: (opacity: number = 0.1): string => {
    return `rgba(255, 255, 255, ${opacity})`
  },
} as const

// Type definitions for better TypeScript support
export type ColorScale = typeof BaseColors.brand
export type ColorValue = string
export type SemanticColorKey = keyof typeof SemanticColors
export type ColorToken =
  | `brand.${keyof typeof BaseColors.brand}`
  | `neutral.${keyof typeof BaseColors.neutral}`
  | `dark.${keyof typeof BaseColors.dark}`
  | `success.${keyof typeof BaseColors.success}`
  | `warning.${keyof typeof BaseColors.warning}`
  | `error.${keyof typeof BaseColors.error}`
  | `info.${keyof typeof BaseColors.info}`

// CSS Custom Properties generation
export const generateCSSCustomProperties = (): Record<string, string> => {
  const properties: Record<string, string> = {}

  // Generate base color properties
  Object.entries(BaseColors).forEach(([colorName, shades]) => {
    if (colorName === 'gradient') {
      // Handle gradient colors
      Object.entries(shades).forEach(([gradientName, gradientColors]) => {
        properties[`--color-gradient-${gradientName}-from`] =
          gradientColors.from
        properties[`--color-gradient-${gradientName}-to`] = gradientColors.to
      })
    } else {
      // Regular color scales
      Object.entries(shades).forEach(([shade, value]) => {
        properties[`--color-${colorName}-${shade}`] = value
      })
    }
  })

  // Generate semantic color properties
  Object.entries(SemanticColors).forEach(([category, colors]) => {
    Object.entries(colors).forEach(([name, value]) => {
      properties[`--color-${category}-${name}`] = value
    })
  })

  return properties
}

// Theme configuration
export const ThemeConfig = {
  light: {
    colors: SemanticColors,
    name: 'light',
  },
  dark: {
    colors: {
      ...SemanticColors,
      // Override colors for dark theme
      text: {
        primary: BaseColors.dark[600],
        secondary: BaseColors.dark[500],
        tertiary: BaseColors.dark[400],
        inverse: BaseColors.dark[50],
        disabled: BaseColors.dark[300],
        onBrand: BaseColors.dark[50],
        onSuccess: BaseColors.success[50],
        onWarning: BaseColors.warning[50],
        onError: BaseColors.error[50],
        onInfo: BaseColors.info[50],
      },
      background: {
        primary: BaseColors.dark[50],
        secondary: BaseColors.dark[100],
        tertiary: BaseColors.dark[200],
        inverse: BaseColors.dark[600],
        elevated: BaseColors.dark[100],
        overlay: 'rgba(0, 0, 0, 0.7)',
        disabled: BaseColors.dark[100],
      },
    },
    name: 'dark',
  },
} as const

export type ThemeName = keyof typeof ThemeConfig
