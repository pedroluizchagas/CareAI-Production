'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

interface Plan {
  id: string
  name: string
  description: string
  price: number
  currency: string
  interval: string
  features: string[]
  popular: boolean
  maxTasks: number
  maxStorage: number
}

interface UserSubscription {
  id: string
  plan_id: string
  status: string
}

export default function PricingPage() {
  const [plans, setPlans] = useState<Record<string, Plan>>({})
  const [currentSubscription, setCurrentSubscription] =
    useState<UserSubscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadPlansAndSubscription()
  }, [])

  const loadPlansAndSubscription = async () => {
    try {
      setLoading(true)

      // Carrega planos disponíveis
      const plansResponse = await fetch('/api/stripe/plans')
      const plansData = await plansResponse.json()

      if (plansData.success) {
        setPlans(plansData.data)
      }

      // Carrega assinatura atual (se autenticado)
      const token = localStorage.getItem('auth_token')
      const userId = localStorage.getItem('user_id')

      if (token && userId) {
        const subscriptionResponse = await fetch(
          `/api/billing/subscription/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (subscriptionResponse.ok) {
          const subscriptionData = await subscriptionResponse.json()
          setCurrentSubscription(subscriptionData.data)
        }
      }
    } catch (err) {
      setError('Erro ao carregar informações de preços')
      console.error('Erro:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUpgrade = async (planId: string) => {
    const token = localStorage.getItem('auth_token')
    const userId = localStorage.getItem('user_id')
    const userEmail = localStorage.getItem('user_email')

    if (!token || !userId) {
      // Redireciona para login
      window.location.href = '/auth/login?redirect=pricing'
      return
    }

    try {
      setCheckoutLoading(planId)

      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan_id: planId,
          user_id: userId,
          user_email: userEmail,
          success_url: `${window.location.origin}/billing/success`,
          cancel_url: `${window.location.origin}/pricing`,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Redireciona para checkout do Stripe
        window.location.href = data.checkout_url
      } else {
        throw new Error(data.error || 'Erro ao criar checkout')
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao processar pagamento'
      )
      console.error('Erro no checkout:', err)
    } finally {
      setCheckoutLoading(null)
    }
  }

  const formatPrice = (price: number, currency: string, interval: string) => {
    if (price === 0) return 'Gratuito'

    const formatter = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency.toUpperCase(),
    })

    return `${formatter.format(price)}/${interval === 'month' ? 'mês' : 'ano'}`
  }

  const isCurrentPlan = (planId: string) => {
    return currentSubscription?.plan_id === planId
  }

  const getPlanBadge = (plan: Plan) => {
    if (plan.popular) {
      return (
        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
          <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
            Mais Popular
          </span>
        </div>
      )
    }
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Carregando planos...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            CareAI – Plano Essencial
          </h1>
          <p className="mt-4 text-xl text-gray-600 max-w-2xl mx-auto">
            Potencialize sua produtividade com inteligência artificial completa.
            1 agente IA, 30 min Whisper e 60k tokens GPT-4o por apenas R$
            39,00/mês.
          </p>
          <div className="mt-6">
            <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-green-100 text-green-800">
              ✨ 7 dias de trial gratuito
            </span>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-8 max-w-md mx-auto">
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Current Subscription Info */}
        {currentSubscription && (
          <div className="mt-8 max-w-md mx-auto">
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <p className="text-blue-800 text-sm">
                <strong>Plano atual:</strong>{' '}
                {plans[currentSubscription.plan_id]?.name ||
                  currentSubscription.plan_id}
                {currentSubscription.status === 'active'
                  ? ' (Ativo)'
                  : ` (${currentSubscription.status})`}
              </p>
            </div>
          </div>
        )}

        {/* Pricing Card - Plano Único */}
        <div className="mt-12 max-w-lg mx-auto">
          {Object.values(plans).map((plan) => (
            <div key={plan.id} className="relative">
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-full text-sm font-medium">
                  🚀 Plano Único
                </span>
              </div>

              <Card className="ring-2 ring-blue-600 shadow-2xl">
                <div className="p-10">
                  {/* Plan Header */}
                  <div className="text-center">
                    <h3 className="text-3xl font-bold text-gray-900">
                      {plan.name}
                    </h3>
                    <p className="mt-3 text-gray-600">{plan.description}</p>
                    <div className="mt-6">
                      <span className="text-5xl font-extrabold text-gray-900">
                        {formatPrice(plan.price, plan.currency, plan.interval)}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <ul className="mt-10 space-y-4">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-green-500 mr-3 text-lg">✓</span>
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Limits Info */}
                  <div className="mt-8 pt-8 border-t border-gray-200">
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="font-semibold text-lg text-gray-900">
                          Ilimitadas
                        </div>
                        <div>Tarefas</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="font-semibold text-lg text-gray-900">
                          {plan.maxStorage}GB
                        </div>
                        <div>Armazenamento</div>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="mt-8">
                    {isCurrentPlan(plan.id) ? (
                      <Button
                        variant="secondary"
                        className="w-full py-4 text-lg"
                        disabled
                      >
                        ✅ Plano Ativo
                      </Button>
                    ) : (
                      <Button
                        variant="default"
                        className="w-full py-4 text-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                        onClick={() => handleUpgrade(plan.id)}
                        disabled={checkoutLoading === plan.id}
                      >
                        {checkoutLoading === plan.id ? (
                          <div className="flex items-center">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                            Processando...
                          </div>
                        ) : (
                          '🚀 Começar Agora - 7 dias grátis'
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            Perguntas Frequentes
          </h2>

          <div className="max-w-3xl mx-auto">
            <div className="space-y-6">
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Posso cancelar a qualquer momento?
                </h3>
                <p className="text-gray-600">
                  Sim! Você pode cancelar sua assinatura a qualquer momento.
                  Você continuará tendo acesso aos recursos premium até o final
                  do período pago.
                </p>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Como funciona o trial de 7 dias?
                </h3>
                <p className="text-gray-600">
                  Você tem 7 dias para experimentar todas as funcionalidades do
                  CareAI sem pagar nada. Inclui acesso completo a 1 agente IA,
                  Whisper e GPT-4o. Cancele a qualquer momento.
                </p>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Métodos de pagamento aceitos?
                </h3>
                <p className="text-gray-600">
                  Aceitamos cartões de crédito/débito e PIX. Todos os pagamentos
                  são processados de forma segura pelo Stripe.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Support */}
        <div className="mt-16 text-center">
          <p className="text-gray-600">
            Precisa de ajuda para escolher o plano ideal?{' '}
            <a href="/contact" className="text-blue-600 hover:underline">
              Entre em contato conosco
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
