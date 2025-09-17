import 'reflect-metadata'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Suspense } from 'react'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

export const metadata: Metadata = {
  title: 'CareAI - Seu Assistente Pessoal Inteligente',
  description:
    'Gerencie sua rotina diária com inteligência artificial. Organize tarefas, agenda, metas e muito mais.',
  keywords: ['assistente AI', 'produtividade', 'agenda', 'tarefas', 'metas'],
  authors: [{ name: 'Empria' }],
  creator: 'Empria',
  publisher: 'Empria',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      {
        url: '/favicon.svg',
        type: 'image/svg+xml',
      },
    ],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#3b82f6',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

// ✅ OTIMIZAÇÃO: Lazy loading do DI setup
const DISetup = () => {
  if (typeof window !== 'undefined') {
    import('../shared/di/setup').then(({ setupDependencies }) => {
      setupDependencies()
    })
  }
  return null
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={`${inter.className} min-h-screen`}>
        <DISetup />
        <Suspense
          fallback={
            <div className="min-h-screen bg-gradient-main flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          }
        >
          {children}
        </Suspense>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background:
                'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
              backdropFilter: 'blur(15px)',
              WebkitBackdropFilter: 'blur(15px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              borderRadius: '1rem',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.3)',
            },
            success: {
              iconTheme: {
                primary: '#3b82f6',
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#ffffff',
              },
            },
          }}
        />
      </body>
    </html>
  )
}
