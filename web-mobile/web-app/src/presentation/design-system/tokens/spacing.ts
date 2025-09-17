/**
 * Design System - Spacing Tokens
 *
 * Consistent spacing system with semantic naming and mathematical progression.
 * Follows 8px grid system for better alignment and consistency.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

// Base spacing scale (8px grid system)
export const SpacingScale = {
  0: '0px',
  px: '1px',
  0.5: '0.125rem', // 2px
  1: '0.25rem', // 4px
  1.5: '0.375rem', // 6px
  2: '0.5rem', // 8px
  2.5: '0.625rem', // 10px
  3: '0.75rem', // 12px
  3.5: '0.875rem', // 14px
  4: '1rem', // 16px
  5: '1.25rem', // 20px
  6: '1.5rem', // 24px
  7: '1.75rem', // 28px
  8: '2rem', // 32px
  9: '2.25rem', // 36px
  10: '2.5rem', // 40px
  11: '2.75rem', // 44px
  12: '3rem', // 48px
  14: '3.5rem', // 56px
  16: '4rem', // 64px
  20: '5rem', // 80px
  24: '6rem', // 96px
  28: '7rem', // 112px
  32: '8rem', // 128px
  36: '9rem', // 144px
  40: '10rem', // 160px
  44: '11rem', // 176px
  48: '12rem', // 192px
  52: '13rem', // 208px
  56: '14rem', // 224px
  60: '15rem', // 240px
  64: '16rem', // 256px
  72: '18rem', // 288px
  80: '20rem', // 320px
  96: '24rem', // 384px
} as const

// Semantic spacing tokens
export const Spacing = {
  // Micro spacing
  micro: {
    xs: SpacingScale[0.5],
    sm: SpacingScale[1],
    md: SpacingScale[1.5],
    lg: SpacingScale[2],
  },

  // Component spacing
  component: {
    xs: SpacingScale[2], // 8px
    sm: SpacingScale[3], // 12px
    md: SpacingScale[4], // 16px
    lg: SpacingScale[6], // 24px
    xl: SpacingScale[8], // 32px
    '2xl': SpacingScale[10], // 40px
    '3xl': SpacingScale[12], // 48px
  },

  // Layout spacing
  layout: {
    xs: SpacingScale[4], // 16px
    sm: SpacingScale[6], // 24px
    md: SpacingScale[8], // 32px
    lg: SpacingScale[12], // 48px
    xl: SpacingScale[16], // 64px
    '2xl': SpacingScale[20], // 80px
    '3xl': SpacingScale[24], // 96px
    '4xl': SpacingScale[32], // 128px
    '5xl': SpacingScale[40], // 160px
    '6xl': SpacingScale[48], // 192px
  },

  // Section spacing
  section: {
    xs: SpacingScale[8], // 32px
    sm: SpacingScale[12], // 48px
    md: SpacingScale[16], // 64px
    lg: SpacingScale[24], // 96px
    xl: SpacingScale[32], // 128px
    '2xl': SpacingScale[40], // 160px
    '3xl': SpacingScale[48], // 192px
    '4xl': SpacingScale[64], // 256px
    '5xl': SpacingScale[80], // 320px
    '6xl': SpacingScale[96], // 384px
  },

  // Container spacing
  container: {
    xs: SpacingScale[4], // 16px
    sm: SpacingScale[6], // 24px
    md: SpacingScale[8], // 32px
    lg: SpacingScale[12], // 48px
    xl: SpacingScale[16], // 64px
  },

  // Inset spacing (padding)
  inset: {
    xs: SpacingScale[1], // 4px
    sm: SpacingScale[2], // 8px
    md: SpacingScale[3], // 12px
    lg: SpacingScale[4], // 16px
    xl: SpacingScale[6], // 24px
    '2xl': SpacingScale[8], // 32px
    '3xl': SpacingScale[12], // 48px
  },

  // Stack spacing (gap between items)
  stack: {
    xs: SpacingScale[1], // 4px
    sm: SpacingScale[2], // 8px
    md: SpacingScale[3], // 12px
    lg: SpacingScale[4], // 16px
    xl: SpacingScale[6], // 24px
    '2xl': SpacingScale[8], // 32px
    '3xl': SpacingScale[12], // 48px
  },

  // Interactive spacing
  interactive: {
    xs: SpacingScale[2], // 8px - Touch targets
    sm: SpacingScale[3], // 12px - Button padding
    md: SpacingScale[4], // 16px - Form fields
    lg: SpacingScale[6], // 24px - Cards
    xl: SpacingScale[8], // 32px - Sections
  },
} as const

// Responsive spacing utilities
export const ResponsiveSpacing = {
  // Breakpoint-based spacing
  responsive: {
    xs: {
      mobile: SpacingScale[2],
      tablet: SpacingScale[3],
      desktop: SpacingScale[4],
    },
    sm: {
      mobile: SpacingScale[3],
      tablet: SpacingScale[4],
      desktop: SpacingScale[6],
    },
    md: {
      mobile: SpacingScale[4],
      tablet: SpacingScale[6],
      desktop: SpacingScale[8],
    },
    lg: {
      mobile: SpacingScale[6],
      tablet: SpacingScale[8],
      desktop: SpacingScale[12],
    },
    xl: {
      mobile: SpacingScale[8],
      tablet: SpacingScale[12],
      desktop: SpacingScale[16],
    },
    '2xl': {
      mobile: SpacingScale[12],
      tablet: SpacingScale[16],
      desktop: SpacingScale[20],
    },
    '3xl': {
      mobile: SpacingScale[16],
      tablet: SpacingScale[20],
      desktop: SpacingScale[24],
    },
  },

  // Fluid spacing using clamp
  fluid: {
    xs: 'clamp(0.5rem, 1vw, 1rem)',
    sm: 'clamp(0.75rem, 1.5vw, 1.5rem)',
    md: 'clamp(1rem, 2vw, 2rem)',
    lg: 'clamp(1.5rem, 3vw, 3rem)',
    xl: 'clamp(2rem, 4vw, 4rem)',
    '2xl': 'clamp(2.5rem, 5vw, 5rem)',
    '3xl': 'clamp(3rem, 6vw, 6rem)',
  },
} as const

// Spacing utilities
export const spacingUtils = {
  /**
   * Generate spacing CSS for all sides
   */
  all: (value: string) => ({
    padding: value,
    margin: value,
  }),

  /**
   * Generate padding utilities
   */
  padding: {
    all: (value: string) => ({ padding: value }),
    x: (value: string) => ({ paddingLeft: value, paddingRight: value }),
    y: (value: string) => ({ paddingTop: value, paddingBottom: value }),
    top: (value: string) => ({ paddingTop: value }),
    right: (value: string) => ({ paddingRight: value }),
    bottom: (value: string) => ({ paddingBottom: value }),
    left: (value: string) => ({ paddingLeft: value }),
  },

  /**
   * Generate margin utilities
   */
  margin: {
    all: (value: string) => ({ margin: value }),
    x: (value: string) => ({ marginLeft: value, marginRight: value }),
    y: (value: string) => ({ marginTop: value, marginBottom: value }),
    top: (value: string) => ({ marginTop: value }),
    right: (value: string) => ({ marginRight: value }),
    bottom: (value: string) => ({ marginBottom: value }),
    left: (value: string) => ({ marginLeft: value }),
  },

  /**
   * Generate gap utilities
   */
  gap: {
    all: (value: string) => ({ gap: value }),
    x: (value: string) => ({ columnGap: value }),
    y: (value: string) => ({ rowGap: value }),
  },

  /**
   * Generate inset utilities
   */
  inset: {
    all: (value: string) => ({ inset: value }),
    x: (value: string) => ({ left: value, right: value }),
    y: (value: string) => ({ top: value, bottom: value }),
    top: (value: string) => ({ top: value }),
    right: (value: string) => ({ right: value }),
    bottom: (value: string) => ({ bottom: value }),
    left: (value: string) => ({ left: value }),
  },

  /**
   * Generate scroll spacing
   */
  scroll: {
    padding: (value: string) => ({ scrollPadding: value }),
    margin: (value: string) => ({ scrollMargin: value }),
  },

  /**
   * Generate responsive spacing
   */
  responsive: (
    mobile: string,
    tablet: string,
    desktop: string,
    property: 'padding' | 'margin' | 'gap' = 'padding'
  ) => ({
    [property]: mobile,
    '@media (min-width: 768px)': {
      [property]: tablet,
    },
    '@media (min-width: 1024px)': {
      [property]: desktop,
    },
  }),

  /**
   * Generate safe area spacing (for mobile)
   */
  safeArea: {
    top: 'env(safe-area-inset-top)',
    right: 'env(safe-area-inset-right)',
    bottom: 'env(safe-area-inset-bottom)',
    left: 'env(safe-area-inset-left)',
  },
} as const

// Layout-specific spacing presets
export const LayoutSpacing = {
  // Container presets
  container: {
    page: {
      paddingX: Spacing.container.md,
      paddingY: Spacing.layout.md,
    },
    section: {
      paddingX: Spacing.container.sm,
      paddingY: Spacing.section.sm,
    },
    card: {
      padding: Spacing.component.lg,
      gap: Spacing.stack.md,
    },
  },

  // Grid presets
  grid: {
    tight: { gap: Spacing.stack.xs },
    normal: { gap: Spacing.stack.md },
    loose: { gap: Spacing.stack.lg },
  },

  // Stack presets
  stack: {
    tight: { gap: Spacing.stack.xs },
    normal: { gap: Spacing.stack.md },
    loose: { gap: Spacing.stack.lg },
  },

  // Form presets
  form: {
    fieldGap: Spacing.stack.lg,
    fieldPadding: Spacing.interactive.md,
    labelGap: Spacing.stack.sm,
  },

  // Navigation presets
  navigation: {
    itemGap: Spacing.stack.sm,
    itemPadding: Spacing.interactive.sm,
    sectionGap: Spacing.layout.sm,
  },
} as const

// CSS Custom Properties generation
export const generateSpacingCSS = (): Record<string, string> => {
  const properties: Record<string, string> = {}

  // Generate base spacing scale properties
  Object.entries(SpacingScale).forEach(([name, value]) => {
    properties[`--spacing-${name}`] = value
  })

  // Generate semantic spacing properties
  Object.entries(Spacing).forEach(([category, sizes]) => {
    Object.entries(sizes).forEach(([name, value]) => {
      properties[`--spacing-${category}-${name}`] = value
    })
  })

  // Generate responsive spacing properties
  Object.entries(ResponsiveSpacing.responsive).forEach(
    ([name, breakpoints]) => {
      Object.entries(breakpoints).forEach(([breakpoint, value]) => {
        properties[`--spacing-${name}-${breakpoint}`] = value
      })
    }
  )

  // Generate fluid spacing properties
  Object.entries(ResponsiveSpacing.fluid).forEach(([name, value]) => {
    properties[`--spacing-fluid-${name}`] = value
  })

  return properties
}

// Type definitions
export type SpacingScaleKey = keyof typeof SpacingScale
export type SpacingCategoryKey = keyof typeof Spacing
export type SpacingSizeKey =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'
  | '6xl'
export type SpacingValue = string
export type ResponsiveSpacingKey = keyof typeof ResponsiveSpacing.responsive
export type FluidSpacingKey = keyof typeof ResponsiveSpacing.fluid

// Common spacing combinations
export const SpacingCombinations = {
  // Button spacing
  button: {
    sm: { paddingX: Spacing.interactive.sm, paddingY: Spacing.micro.sm },
    md: { paddingX: Spacing.interactive.md, paddingY: Spacing.micro.md },
    lg: { paddingX: Spacing.interactive.lg, paddingY: Spacing.micro.lg },
  },

  // Input spacing
  input: {
    sm: { paddingX: Spacing.interactive.sm, paddingY: Spacing.micro.md },
    md: { paddingX: Spacing.interactive.md, paddingY: Spacing.micro.lg },
    lg: { paddingX: Spacing.interactive.lg, paddingY: Spacing.component.sm },
  },

  // Card spacing
  card: {
    sm: { padding: Spacing.component.md, gap: Spacing.stack.sm },
    md: { padding: Spacing.component.lg, gap: Spacing.stack.md },
    lg: { padding: Spacing.component.xl, gap: Spacing.stack.lg },
  },
} as const

// Default spacing configuration
export const DefaultSpacing = {
  component: Spacing.component.md,
  layout: Spacing.layout.md,
  section: Spacing.section.md,
  container: Spacing.container.md,
  stack: Spacing.stack.md,
} as const
