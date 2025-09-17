/**
 * Design System - Typography Tokens
 *
 * Comprehensive typography system with semantic naming, accessibility support,
 * and responsive scaling. Follows BigTech design system patterns.
 *
 * @author CareAI Engineering Team
 * @since v1.0.0
 */

// Font family definitions
export const FontFamily = {
  sans: [
    'Inter',
    'system-ui',
    '-apple-system',
    'BlinkMacSystemFont',
    'Segoe UI',
    'sans-serif',
  ],
  serif: ['Georgia', 'serif'],
  mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
} as const

// Font weight scale
export const FontWeight = {
  thin: 100,
  extraLight: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
  extraBold: 800,
  black: 900,
} as const

// Font size scale (in rem)
export const FontSize = {
  xs: '0.75rem', // 12px
  sm: '0.875rem', // 14px
  base: '1rem', // 16px
  lg: '1.125rem', // 18px
  xl: '1.25rem', // 20px
  '2xl': '1.5rem', // 24px
  '3xl': '1.875rem', // 30px
  '4xl': '2.25rem', // 36px
  '5xl': '3rem', // 48px
  '6xl': '3.75rem', // 60px
  '7xl': '4.5rem', // 72px
  '8xl': '6rem', // 96px
  '9xl': '8rem', // 128px
} as const

// Line height scale
export const LineHeight = {
  none: 1,
  tight: 1.25,
  snug: 1.375,
  normal: 1.5,
  relaxed: 1.625,
  loose: 2,
} as const

// Letter spacing scale
export const LetterSpacing = {
  tighter: '-0.05em',
  tight: '-0.025em',
  normal: '0em',
  wide: '0.025em',
  wider: '0.05em',
  widest: '0.1em',
} as const

// Typography variants
export const TypographyVariants = {
  // Display styles
  display: {
    '2xl': {
      fontSize: FontSize['8xl'],
      lineHeight: LineHeight.none,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    xl: {
      fontSize: FontSize['7xl'],
      lineHeight: LineHeight.none,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    lg: {
      fontSize: FontSize['6xl'],
      lineHeight: LineHeight.none,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    md: {
      fontSize: FontSize['5xl'],
      lineHeight: LineHeight.none,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    sm: {
      fontSize: FontSize['4xl'],
      lineHeight: LineHeight.tight,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    xs: {
      fontSize: FontSize['3xl'],
      lineHeight: LineHeight.tight,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
  },

  // Heading styles
  heading: {
    h1: {
      fontSize: FontSize['4xl'],
      lineHeight: LineHeight.tight,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    h2: {
      fontSize: FontSize['3xl'],
      lineHeight: LineHeight.tight,
      letterSpacing: LetterSpacing.tight,
      fontWeight: FontWeight.bold,
      fontFamily: FontFamily.sans.join(', '),
    },
    h3: {
      fontSize: FontSize['2xl'],
      lineHeight: LineHeight.tight,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
    },
    h4: {
      fontSize: FontSize.xl,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
    },
    h5: {
      fontSize: FontSize.lg,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
    },
    h6: {
      fontSize: FontSize.base,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
    },
  },

  // Body text styles
  body: {
    xl: {
      fontSize: FontSize.xl,
      lineHeight: LineHeight.relaxed,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
    lg: {
      fontSize: FontSize.lg,
      lineHeight: LineHeight.relaxed,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
    md: {
      fontSize: FontSize.base,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
    sm: {
      fontSize: FontSize.sm,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
    xs: {
      fontSize: FontSize.xs,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
  },

  // Label styles
  label: {
    lg: {
      fontSize: FontSize.base,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.medium,
      fontFamily: FontFamily.sans.join(', '),
    },
    md: {
      fontSize: FontSize.sm,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.medium,
      fontFamily: FontFamily.sans.join(', '),
    },
    sm: {
      fontSize: FontSize.xs,
      lineHeight: LineHeight.snug,
      letterSpacing: LetterSpacing.wide,
      fontWeight: FontWeight.medium,
      fontFamily: FontFamily.sans.join(', '),
    },
  },

  // Code styles
  code: {
    lg: {
      fontSize: FontSize.base,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.mono.join(', '),
    },
    md: {
      fontSize: FontSize.sm,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.mono.join(', '),
    },
    sm: {
      fontSize: FontSize.xs,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.mono.join(', '),
    },
  },

  // Caption styles
  caption: {
    lg: {
      fontSize: FontSize.sm,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
    md: {
      fontSize: FontSize.xs,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeight.regular,
      fontFamily: FontFamily.sans.join(', '),
    },
  },

  // Overline styles
  overline: {
    lg: {
      fontSize: FontSize.sm,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.wider,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
      textTransform: 'uppercase' as const,
    },
    md: {
      fontSize: FontSize.xs,
      lineHeight: LineHeight.normal,
      letterSpacing: LetterSpacing.wider,
      fontWeight: FontWeight.semiBold,
      fontFamily: FontFamily.sans.join(', '),
      textTransform: 'uppercase' as const,
    },
  },
} as const

// Responsive typography utilities
export const ResponsiveTypography = {
  // Responsive font sizes
  responsiveScale: {
    xs: { min: '12px', max: '14px' },
    sm: { min: '14px', max: '16px' },
    base: { min: '16px', max: '18px' },
    lg: { min: '18px', max: '20px' },
    xl: { min: '20px', max: '24px' },
    '2xl': { min: '24px', max: '30px' },
    '3xl': { min: '30px', max: '36px' },
    '4xl': { min: '36px', max: '48px' },
    '5xl': { min: '48px', max: '60px' },
    '6xl': { min: '60px', max: '72px' },
  },

  // Fluid typography CSS function
  clamp: (minSize: string, preferredSize: string, maxSize: string): string => {
    return `clamp(${minSize}, ${preferredSize}, ${maxSize})`
  },

  // Generate responsive font size
  responsiveSize: (size: string): string => {
    const scale =
      ResponsiveTypography.responsiveScale[
        size as keyof typeof ResponsiveTypography.responsiveScale
      ]
    if (!scale) return '1rem'
    const { min, max } = scale
    return `clamp(${min}, ${min} + (${max} - ${min}) * ((100vw - 320px) / (1200 - 320)), ${max})`
  },
} as const

// Typography utilities
export const typographyUtils = {
  /**
   * Generate CSS for typography variant
   */
  getVariantStyles: (
    variant: keyof typeof TypographyVariants,
    size: string
  ) => {
    const styles =
      TypographyVariants[variant]?.[
        size as keyof (typeof TypographyVariants)[typeof variant]
      ]
    return styles || {}
  },

  /**
   * Generate truncation styles
   */
  truncate: (lines: number = 1) => ({
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical' as const,
  }),

  /**
   * Generate text gradient styles
   */
  textGradient: (gradient: string) => ({
    background: gradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  }),

  /**
   * Generate text shadow styles
   */
  textShadow: {
    sm: '0 1px 2px rgb(0 0 0 / 0.05)',
    DEFAULT: '0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px rgb(0 0 0 / 0.06)',
    lg: '0 10px 15px rgb(0 0 0 / 0.1), 0 4px 6px rgb(0 0 0 / 0.05)',
    xl: '0 20px 25px rgb(0 0 0 / 0.1), 0 10px 10px rgb(0 0 0 / 0.04)',
    '2xl': '0 25px 50px rgb(0 0 0 / 0.25)',
    none: 'none',
  },
} as const

// CSS Custom Properties generation
export const generateTypographyCSS = (): Record<string, string> => {
  const properties: Record<string, string> = {}

  // Font family properties
  Object.entries(FontFamily).forEach(([name, fonts]) => {
    properties[`--font-family-${name}`] = fonts.join(', ')
  })

  // Font weight properties
  Object.entries(FontWeight).forEach(([name, weight]) => {
    properties[`--font-weight-${name}`] = weight.toString()
  })

  // Font size properties
  Object.entries(FontSize).forEach(([name, size]) => {
    properties[`--font-size-${name}`] = size
  })

  // Line height properties
  Object.entries(LineHeight).forEach(([name, height]) => {
    properties[`--line-height-${name}`] = height.toString()
  })

  // Letter spacing properties
  Object.entries(LetterSpacing).forEach(([name, spacing]) => {
    properties[`--letter-spacing-${name}`] = spacing
  })

  return properties
}

// Type definitions
export type FontFamilyKey = keyof typeof FontFamily
export type FontWeightKey = keyof typeof FontWeight
export type FontSizeKey = keyof typeof FontSize
export type LineHeightKey = keyof typeof LineHeight
export type LetterSpacingKey = keyof typeof LetterSpacing
export type TypographyVariantKey = keyof typeof TypographyVariants
export type TypographyStyle = {
  fontSize: string
  lineHeight: number
  letterSpacing: string
  fontWeight: number
  fontFamily: string
  textTransform?: 'uppercase' | 'lowercase' | 'capitalize' | 'none'
}

//  Flat mapping for simplified variants (Text component compatibility)
export const textVariants = {
  // Display variants
  'display-2xl': TypographyVariants.display['2xl'],
  'display-xl': TypographyVariants.display.xl,
  'display-lg': TypographyVariants.display.lg,
  'display-md': TypographyVariants.display.md,
  'display-sm': TypographyVariants.display.sm,
  'display-xs': TypographyVariants.display.xs,

  // Heading variants
  'heading-1': TypographyVariants.heading.h1,
  'heading-2': TypographyVariants.heading.h2,
  'heading-3': TypographyVariants.heading.h3,
  'heading-4': TypographyVariants.heading.h4,
  'heading-5': TypographyVariants.heading.h5,
  'heading-6': TypographyVariants.heading.h6,

  // Body variants
  'body-xl': TypographyVariants.body.xl,
  'body-lg': TypographyVariants.body.lg,
  'body-md': TypographyVariants.body.md,
  'body-sm': TypographyVariants.body.sm,
  'body-xs': TypographyVariants.body.xs,

  // Label variants
  'label-lg': TypographyVariants.label.lg,
  'label-md': TypographyVariants.label.md,
  'label-sm': TypographyVariants.label.sm,

  // Code variants
  'code-lg': TypographyVariants.code.lg,
  'code-md': TypographyVariants.code.md,
  'code-sm': TypographyVariants.code.sm,

  // Caption variants
  'caption-lg': TypographyVariants.caption.lg,
  'caption-md': TypographyVariants.caption.md,
  'caption-sm': TypographyVariants.caption.md,

  // Overline variants
  'overline-lg': TypographyVariants.overline.lg,
  'overline-md': TypographyVariants.overline.md,
} as const

export type TextVariant = keyof typeof textVariants

// Default typography configuration
export const DefaultTypography = {
  fontFamily: FontFamily.sans,
  fontSize: FontSize.base,
  fontWeight: FontWeight.regular,
  lineHeight: LineHeight.normal,
  letterSpacing: LetterSpacing.normal,
} as const
