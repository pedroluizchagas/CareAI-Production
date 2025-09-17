'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { forwardRef } from 'react'
import type {
  HTMLMotionProps,
  AnimatePresenceProps,
  Target,
  Transition,
} from 'framer-motion'

// ✅ SOLID: Interface Segregation - Interfaces específicas para cada uso
// Usando tipos nativos do framer-motion para evitar conflitos
type MotionDivProps = HTMLMotionProps<'div'>
type MotionButtonProps = HTMLMotionProps<'button'>
type MotionSectionProps = HTMLMotionProps<'section'>
type MotionHeaderProps = HTMLMotionProps<'header'>
type MotionAsideProps = HTMLMotionProps<'aside'>
type MotionH1Props = HTMLMotionProps<'h1'>
type MotionPProps = HTMLMotionProps<'p'>

// ✅ SOLID: Single Responsibility - Cada componente tem uma única responsabilidade
const MotionDiv = forwardRef<HTMLDivElement, MotionDivProps>(
  ({ children, ...props }, ref) => (
    <motion.div ref={ref} {...props}>
      {children}
    </motion.div>
  )
)

const MotionButton = forwardRef<HTMLButtonElement, MotionButtonProps>(
  ({ children, ...props }, ref) => (
    <motion.button ref={ref} {...props}>
      {children}
    </motion.button>
  )
)

const MotionSection = forwardRef<HTMLElement, MotionSectionProps>(
  ({ children, ...props }, ref) => (
    <motion.section ref={ref} {...props}>
      {children}
    </motion.section>
  )
)

const MotionHeader = forwardRef<HTMLElement, MotionHeaderProps>(
  ({ children, ...props }, ref) => (
    <motion.header ref={ref} {...props}>
      {children}
    </motion.header>
  )
)

const MotionAside = forwardRef<HTMLElement, MotionAsideProps>(
  ({ children, ...props }, ref) => (
    <motion.aside ref={ref} {...props}>
      {children}
    </motion.aside>
  )
)

const MotionH1 = forwardRef<HTMLHeadingElement, MotionH1Props>(
  ({ children, ...props }, ref) => (
    <motion.h1 ref={ref} {...props}>
      {children}
    </motion.h1>
  )
)

const MotionP = forwardRef<HTMLParagraphElement, MotionPProps>(
  ({ children, ...props }, ref) => (
    <motion.p ref={ref} {...props}>
      {children}
    </motion.p>
  )
)

// ✅ SOLID: Open/Closed Principle - Extensível para novos tipos
const MotionAnimatePresence = (props: AnimatePresenceProps) => (
  <AnimatePresence {...props} />
)

// ✅ SOLID: Dependency Inversion - Abstração das animações
// Tipos mais específicos para evitar conflitos
type AnimationVariant = {
  initial: Target
  animate: Target
  exit: Target
  transition: Transition
}

export const fadeInUp: AnimationVariant = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 },
}

export const fadeInScale: AnimationVariant = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { duration: 0.3 },
}

export const slideInRight: AnimationVariant = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.3 },
}

export const slideInLeft: AnimationVariant = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
  transition: { duration: 0.3 },
}

// ✅ SOLID: Liskov Substitution - Componentes podem ser substituídos
export const Motion = {
  div: MotionDiv,
  button: MotionButton,
  section: MotionSection,
  header: MotionHeader,
  aside: MotionAside,
  h1: MotionH1,
  p: MotionP,
  AnimatePresence: MotionAnimatePresence,
  // Variantes de animação padronizadas
  variants: {
    fadeInUp,
    fadeInScale,
    slideInRight,
    slideInLeft,
  },
}

// Nomes dos componentes para debugging
MotionDiv.displayName = 'MotionDiv'
MotionButton.displayName = 'MotionButton'
MotionSection.displayName = 'MotionSection'
MotionHeader.displayName = 'MotionHeader'
MotionAside.displayName = 'MotionAside'
MotionH1.displayName = 'MotionH1'
MotionP.displayName = 'MotionP'
