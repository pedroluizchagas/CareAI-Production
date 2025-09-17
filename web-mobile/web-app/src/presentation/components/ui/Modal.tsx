'use client'

import React, { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '../../utils/cn'
import { Logger } from '../../../domain/common/Logger'

const logger = Logger.getInstance()

const modalOverlayVariants = cva(
  'fixed inset-0 z-50 bg-background/80 backdrop-blur-sm transition-all duration-300',
  {
    variants: {
      variant: {
        default:
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        blur: 'backdrop-blur-md',
        dark: 'bg-black/50',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

const modalContentVariants = cva(
  'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg',
  {
    variants: {
      size: {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        '5xl': 'max-w-5xl',
        '6xl': 'max-w-6xl',
        full: 'max-w-[95vw] max-h-[95vh]',
      },
      position: {
        center: 'top-[50%] translate-y-[-50%]',
        top: 'top-[10%] translate-y-0',
        bottom: 'top-auto bottom-[10%] translate-y-0',
      },
    },
    defaultVariants: {
      size: 'md',
      position: 'center',
    },
  }
)

const modalHeaderVariants = cva(
  'flex flex-col space-y-1.5 text-center sm:text-left'
)

const modalFooterVariants = cva(
  'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2'
)

const modalTitleVariants = cva(
  'text-lg font-semibold leading-none tracking-tight'
)

const modalDescriptionVariants = cva('text-sm text-muted-foreground')

const modalCloseVariants = cva(
  'absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground'
)

export interface ModalProps extends DialogPrimitive.DialogProps {
  trackingId?: string
}

export interface ModalContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
    VariantProps<typeof modalContentVariants> {
  overlayVariant?: VariantProps<typeof modalOverlayVariants>['variant']
  hideCloseButton?: boolean
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onPointerDownOutside?: (event: Event) => void
}

export interface ModalHeaderProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof modalHeaderVariants> {}

export interface ModalFooterProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof modalFooterVariants> {}

export interface ModalTitleProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>,
    VariantProps<typeof modalTitleVariants> {}

export interface ModalDescriptionProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>,
    VariantProps<typeof modalDescriptionVariants> {}

const Modal = ({ trackingId, onOpenChange, ...props }: ModalProps) => {
  const handleOpenChange = (open: boolean) => {
    if (trackingId) {
      logger.info(`Modal ${open ? 'opened' : 'closed'}`, {
        component: 'Modal',
        trackingId,
        action: open ? 'open' : 'close',
      })
    }

    if (onOpenChange) {
      onOpenChange(open)
    }
  }

  return <DialogPrimitive.Root onOpenChange={handleOpenChange} {...props} />
}

const ModalTrigger = DialogPrimitive.Trigger

const ModalPortal = DialogPrimitive.Portal

const ModalClose = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Close
    ref={ref}
    className={cn(modalCloseVariants(), className)}
    {...props}
  />
))
ModalClose.displayName = DialogPrimitive.Close.displayName

const ModalOverlay = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay> &
    VariantProps<typeof modalOverlayVariants>
>(({ className, variant, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(modalOverlayVariants({ variant }), className)}
    {...props}
  />
))
ModalOverlay.displayName = DialogPrimitive.Overlay.displayName

const ModalContent = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  ModalContentProps
>(
  (
    {
      className,
      children,
      size,
      position,
      overlayVariant,
      hideCloseButton,
      ...props
    },
    ref
  ) => (
    <ModalPortal>
      <ModalOverlay variant={overlayVariant} />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(modalContentVariants({ size, position }), className)}
        {...props}
      >
        {children}
        {!hideCloseButton && (
          <ModalClose>
            <svg
              width="15"
              height="15"
              viewBox="0 0 15 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
                fill="currentColor"
                fillRule="evenodd"
                clipRule="evenodd"
              />
            </svg>
            <span className="sr-only">Close</span>
          </ModalClose>
        )}
      </DialogPrimitive.Content>
    </ModalPortal>
  )
)
ModalContent.displayName = DialogPrimitive.Content.displayName

const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(modalHeaderVariants(), className)}
      {...props}
    />
  )
)
ModalHeader.displayName = 'ModalHeader'

const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(modalFooterVariants(), className)}
      {...props}
    />
  )
)
ModalFooter.displayName = 'ModalFooter'

const ModalTitle = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  ModalTitleProps
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(modalTitleVariants(), className)}
    {...props}
  />
))
ModalTitle.displayName = DialogPrimitive.Title.displayName

const ModalDescription = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  ModalDescriptionProps
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn(modalDescriptionVariants(), className)}
    {...props}
  />
))
ModalDescription.displayName = DialogPrimitive.Description.displayName

export {
  Modal,
  ModalPortal,
  ModalOverlay,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
  ModalClose,
  modalOverlayVariants,
  modalContentVariants,
  modalHeaderVariants,
  modalFooterVariants,
  modalTitleVariants,
  modalDescriptionVariants,
  modalCloseVariants,
}
