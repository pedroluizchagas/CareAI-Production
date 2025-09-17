'use client'

import React from 'react'
import { Sidebar } from '../../organisms/Sidebar/Sidebar'
import { cn } from '../../../utils/cn'

interface AppLayoutProps {
  children: React.ReactNode
  className?: string
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  className,
}) => {
  return (
    <div className="min-h-screen bg-neutral-950 flex">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className={cn('flex-1 lg:ml-0', className)}>{children}</main>
    </div>
  )
}
