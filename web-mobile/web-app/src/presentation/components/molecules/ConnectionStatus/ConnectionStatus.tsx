'use client'

import React, { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle, Loader2, Wifi, WifiOff } from 'lucide-react'

interface ConnectionStatusProps {
  className?: string
}

interface ServiceStatus {
  name: string
  url: string
  status: 'checking' | 'online' | 'offline'
  lastCheck: Date | null
}

/**
 * ConnectionStatus Component
 *
 * Displays real-time connection status for backend services.
 * Shows online/offline status and provides visual feedback.
 */
export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  className = '',
}) => {
  const [services, setServices] = useState<ServiceStatus[]>([
    {
      name: 'API Gateway',
      url: process.env['NEXT_PUBLIC_API_BASE_URL'] || 'http://localhost:4000',
      status: 'checking',
      lastCheck: null,
    },
    {
      name: 'NLU Pipeline',
      url:
        process.env['NEXT_PUBLIC_NLU_PIPELINE_URL'] || 'http://localhost:8000',
      status: 'checking',
      lastCheck: null,
    },
  ])

  const [isAllOnline, setIsAllOnline] = useState(false)

  // Check service health
  const checkServiceHealth = async (
    service: ServiceStatus
  ): Promise<boolean> => {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000) // 5s timeout

      const response = await fetch(`${service.url}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      return response.ok
    } catch (error) {
      console.warn(`❌ ${service.name} health check failed:`, error)
      return false
    }
  }

  // Update service status
  const updateServiceStatus = (serviceName: string, isOnline: boolean) => {
    setServices((prev) =>
      prev.map((service) =>
        service.name === serviceName
          ? {
              ...service,
              status: isOnline ? 'online' : 'offline',
              lastCheck: new Date(),
            }
          : service
      )
    )
  }

  // Check all services
  const checkAllServices = async () => {
    for (const service of services) {
      setServices((prev) =>
        prev.map((s) =>
          s.name === service.name ? { ...s, status: 'checking' } : s
        )
      )

      const isOnline = await checkServiceHealth(service)
      updateServiceStatus(service.name, isOnline)
    }
  }

  // Update overall status
  useEffect(() => {
    const allOnline = services.every((s) => s.status === 'online')
    const allChecked = services.every((s) => s.status !== 'checking')

    if (allChecked) {
      setIsAllOnline(allOnline)
    }
  }, [services])

  // Initial check and periodic checks
  useEffect(() => {
    checkAllServices()

    const interval = setInterval(checkAllServices, 30000) // Check every 30s
    return () => clearInterval(interval)
  }, [])

  // Get status icon
  const getStatusIcon = (status: ServiceStatus['status']) => {
    switch (status) {
      case 'checking':
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
      case 'online':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'offline':
        return <AlertCircle className="w-4 h-4 text-red-500" />
    }
  }

  // Get overall status
  const getOverallStatus = () => {
    const hasOffline = services.some((s) => s.status === 'offline')
    const isChecking = services.some((s) => s.status === 'checking')

    if (isChecking) {
      return {
        icon: <Loader2 className="w-4 h-4 animate-spin text-blue-500" />,
        text: 'Verificando conexão...',
        bgColor: 'bg-blue-50 border-blue-200',
        textColor: 'text-blue-800',
      }
    } else if (hasOffline) {
      return {
        icon: <WifiOff className="w-4 h-4 text-red-500" />,
        text: 'Offline - Usando dados locais',
        bgColor: 'bg-red-50 border-red-200',
        textColor: 'text-red-800',
      }
    } else {
      return {
        icon: <Wifi className="w-4 h-4 text-green-500" />,
        text: 'Online - Conectado aos serviços',
        bgColor: 'bg-green-50 border-green-200',
        textColor: 'text-green-800',
      }
    }
  }

  const overallStatus = getOverallStatus()

  if (!process.env['NEXT_PUBLIC_ENABLE_HTTP_REPOSITORIES']) {
    return (
      <div
        className={`p-2 rounded-lg bg-gray-50 border border-gray-200 ${className}`}
      >
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
          <span className="text-sm text-gray-600">Modo offline habilitado</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Overall Status */}
      <div
        className={`p-3 rounded-lg border ${overallStatus.bgColor} ${overallStatus.textColor}`}
      >
        <div className="flex items-center gap-2">
          {overallStatus.icon}
          <span className="text-sm font-medium">{overallStatus.text}</span>
        </div>
      </div>

      {/* Detailed Status (expandable) */}
      <details className="bg-white border border-gray-200 rounded-lg">
        <summary className="p-2 cursor-pointer text-xs text-gray-600 hover:bg-gray-50">
          Ver detalhes das conexões (
          {services.filter((s) => s.status === 'online').length}/
          {services.length} online)
        </summary>

        <div className="p-2 space-y-1 border-t border-gray-100">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                {getStatusIcon(service.status)}
                <span className="font-medium">{service.name}</span>
              </div>

              <div className="text-gray-500">
                <span className="text-xs">
                  {service.url.replace('http://', '').replace('https://', '')}
                </span>
                {service.lastCheck && (
                  <span className="ml-2">
                    {service.lastCheck.toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}

export default ConnectionStatus
