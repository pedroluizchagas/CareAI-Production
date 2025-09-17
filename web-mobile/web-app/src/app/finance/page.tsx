'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BanknotesIcon,
  CreditCardIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  PlusIcon,
  ChartBarIcon,
  WalletIcon,
  SparklesIcon,
  BoltIcon,
  FireIcon,
  ArrowUpIcon,
  ArrowDownIcon,
} from '@heroicons/react/24/outline'
import { Button } from '../../presentation/components/atoms/Button/Button'
import { Text } from '../../presentation/components/atoms/Text/Text'
import { AppLayout } from '../../presentation/components/templates/AppLayout/AppLayout'
import { cn } from '../../presentation/utils/cn'

interface Transaction {
  id: string
  title: string
  amount: number
  type: 'income' | 'expense'
  category: string
  date: Date
  description?: string
}

interface Budget {
  category: string
  allocated: number
  spent: number
  color: 'cosmic' | 'aurora' | 'sunset' | 'ocean' | 'neon'
}

export default function FinancePage() {
  const [mounted, setMounted] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState<
    'week' | 'month' | 'year'
  >('month')

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const transactions: Transaction[] = [
    {
      id: '1',
      title: 'Salário Janeiro',
      amount: 8500,
      type: 'income',
      category: 'Salário',
      date: new Date('2024-01-01'),
      description: 'Pagamento mensal',
    },
    {
      id: '2',
      title: 'Supermercado',
      amount: -320,
      type: 'expense',
      category: 'Alimentação',
      date: new Date('2024-01-15'),
      description: 'Compras da semana',
    },
    {
      id: '3',
      title: 'Academia',
      amount: -120,
      type: 'expense',
      category: 'Saúde',
      date: new Date('2024-01-10'),
      description: 'Mensalidade academia',
    },
    {
      id: '4',
      title: 'Freelance',
      amount: 1500,
      type: 'income',
      category: 'Freelance',
      date: new Date('2024-01-20'),
      description: 'Projeto desenvolvido',
    },
  ]

  const budgets: Budget[] = [
    {
      category: 'Alimentação',
      allocated: 800,
      spent: 320,
      color: 'aurora',
    },
    {
      category: 'Transporte',
      allocated: 400,
      spent: 180,
      color: 'ocean',
    },
    {
      category: 'Saúde',
      allocated: 300,
      spent: 120,
      color: 'sunset',
    },
    {
      category: 'Lazer',
      allocated: 500,
      spent: 75,
      color: 'cosmic',
    },
    {
      category: 'Educação',
      allocated: 200,
      spent: 0,
      color: 'neon',
    },
  ]

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)

  const totalExpense = Math.abs(
    transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)
  )

  const balance = totalIncome - totalExpense
  const totalBudget = budgets.reduce((sum, b) => sum + b.allocated, 0)
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount)
  }

  const getBudgetColors = (color: Budget['color']) => {
    const colors = {
      cosmic: {
        bg: 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20',
        progress: 'bg-gradient-to-r from-purple-500 to-indigo-500',
        text: 'text-purple-400',
      },
      aurora: {
        bg: 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20',
        progress: 'bg-gradient-to-r from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
      },
      sunset: {
        bg: 'bg-gradient-to-r from-orange-500/20 to-red-500/20',
        progress: 'bg-gradient-to-r from-orange-500 to-red-500',
        text: 'text-orange-400',
      },
      ocean: {
        bg: 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20',
        progress: 'bg-gradient-to-r from-blue-500 to-cyan-500',
        text: 'text-blue-400',
      },
      neon: {
        bg: 'bg-gradient-to-r from-cyan-500/20 to-pink-500/20',
        progress: 'bg-gradient-to-r from-cyan-500 to-pink-500',
        text: 'text-cyan-400',
      },
    }
    return colors[color]
  }

  const formatDate = (date: Date) => {
    if (!mounted) return '...'
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    })
  }

  return (
    <AppLayout>
      <div className="page-container py-8 space-y-8">
        {/* Enhanced Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Title Section */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <BanknotesIcon className="w-8 h-8 text-emerald-400 animate-pulse" />
              <Text
                variant="display-small"
                color="gradient-aurora"
                className="font-bold"
              >
                Finanças Pessoais
              </Text>
              <ChartBarIcon className="w-8 h-8 text-blue-400 animate-pulse" />
            </div>

            <motion.div
              className="glass-effect-strong rounded-3xl p-6 mx-auto max-w-3xl"
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Text variant="heading-4" color="gradient-ocean" className="mb-2">
                Controle total das suas finanças
              </Text>
              <Text
                variant="body-large"
                color="secondary"
                className="opacity-80"
              >
                Acompanhe receitas, despesas e orçamentos em tempo real
              </Text>
              <div className="flex items-center justify-center mt-4 space-x-2">
                <FireIcon className="w-5 h-5 text-orange-400" />
                <Text variant="label-medium" color="warning">
                  {transactions.length} transação(ões) este mês
                </Text>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Financial Overview Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {/* Balance Card */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <WalletIcon className="w-8 h-8 text-emerald-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Saldo Atual
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {formatCurrency(balance)}
                </Text>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <ArrowUpIcon className="w-4 h-4 text-emerald-400" />
              <Text variant="body-small" color="tertiary">
                +12% vs mês anterior
              </Text>
            </div>
          </motion.div>

          {/* Income Card */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-cyan-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <TrendingUpIcon className="w-8 h-8 text-blue-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Receitas
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {formatCurrency(totalIncome)}
                </Text>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <ArrowUpIcon className="w-4 h-4 text-blue-400" />
              <Text variant="body-small" color="tertiary">
                {transactions.filter((t) => t.type === 'income').length}{' '}
                entradas
              </Text>
            </div>
          </motion.div>

          {/* Expenses Card */}
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-effect rounded-2xl p-6 border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-red-500/10"
          >
            <div className="flex items-center justify-between mb-4">
              <TrendingDownIcon className="w-8 h-8 text-orange-400" />
              <div className="text-right">
                <Text variant="caption-small" color="secondary">
                  Despesas
                </Text>
                <Text variant="heading-2" color="primary" className="font-bold">
                  {formatCurrency(totalExpense)}
                </Text>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <ArrowDownIcon className="w-4 h-4 text-orange-400" />
              <Text variant="body-small" color="tertiary">
                {transactions.filter((t) => t.type === 'expense').length} saídas
              </Text>
            </div>
          </motion.div>
        </motion.div>

        {/* Budget Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <BoltIcon className="w-5 h-5 text-purple-400" />
              <Text
                variant="heading-4"
                color="primary"
                className="font-semibold"
              >
                Orçamentos
              </Text>
            </div>
            <div className="text-right">
              <Text variant="body-small" color="secondary">
                Gasto: {formatCurrency(totalSpent)} de{' '}
                {formatCurrency(totalBudget)}
              </Text>
              <div className="w-32 h-2 bg-dark-200/50 rounded-full mt-1">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgets.map((budget, index) => {
              const colors = getBudgetColors(budget.color)
              const percentage = (budget.spent / budget.allocated) * 100
              const isOverBudget = percentage > 100

              return (
                <motion.div
                  key={budget.category}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  className={cn(
                    'glass-effect rounded-2xl p-6 border backdrop-blur-xl transition-all duration-300',
                    colors.bg,
                    isOverBudget ? 'border-red-500/50' : 'border-white/10'
                  )}
                >
                  <div className="flex items-center justify-between mb-4">
                    <Text
                      variant="label-large"
                      color="primary"
                      className="font-semibold"
                    >
                      {budget.category}
                    </Text>
                    {isOverBudget && (
                      <span className="bg-red-500/20 text-red-400 text-xs font-bold px-2 py-1 rounded-full">
                        ACIMA
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Text variant="body-small" color="secondary">
                        Gasto
                      </Text>
                      <Text
                        variant="label-medium"
                        color="primary"
                        className="font-semibold"
                      >
                        {formatCurrency(budget.spent)}
                      </Text>
                    </div>

                    <div className="flex justify-between items-center">
                      <Text variant="body-small" color="secondary">
                        Orçado
                      </Text>
                      <Text variant="label-medium" color="tertiary">
                        {formatCurrency(budget.allocated)}
                      </Text>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Text variant="caption-small" color="tertiary">
                          Progresso
                        </Text>
                        <Text
                          variant="caption-small"
                          color={isOverBudget ? 'error' : 'primary'}
                        >
                          {percentage.toFixed(0)}%
                        </Text>
                      </div>

                      <div className="w-full h-2 bg-dark-200/50 rounded-full overflow-hidden">
                        <motion.div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            isOverBudget
                              ? 'bg-gradient-to-r from-red-500 to-pink-500'
                              : colors.progress
                          )}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(percentage, 100)}%` }}
                          transition={{
                            delay: 0.2 + 0.1 * index,
                            duration: 0.8,
                          }}
                        />
                      </div>
                    </div>

                    <Text variant="body-small" color="secondary">
                      Restante:{' '}
                      {formatCurrency(
                        Math.max(budget.allocated - budget.spent, 0)
                      )}
                    </Text>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>

        {/* Recent Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CreditCardIcon className="w-5 h-5 text-blue-400" />
              <Text
                variant="heading-4"
                color="primary"
                className="font-semibold"
              >
                Transações Recentes
              </Text>
            </div>
            <Button variant="primary" size="sm" glow>
              <PlusIcon className="w-4 h-4 mr-2" />
              Nova Transação
            </Button>
          </div>

          <div className="space-y-3">
            {transactions.slice(0, 5).map((transaction, index) => (
              <motion.div
                key={transaction.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index }}
                className="glass-effect rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center',
                        transaction.type === 'income'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      )}
                    >
                      {transaction.type === 'income' ? (
                        <ArrowUpIcon className="w-5 h-5" />
                      ) : (
                        <ArrowDownIcon className="w-5 h-5" />
                      )}
                    </div>

                    <div>
                      <Text
                        variant="label-medium"
                        color="primary"
                        className="font-semibold"
                      >
                        {transaction.title}
                      </Text>
                      <div className="flex items-center space-x-2">
                        <Text variant="caption-small" color="tertiary">
                          {transaction.category}
                        </Text>
                        <span className="w-1 h-1 bg-dark-400 rounded-full" />
                        <Text variant="caption-small" color="tertiary">
                          {formatDate(transaction.date)}
                        </Text>
                      </div>
                    </div>
                  </div>

                  <Text
                    variant="label-large"
                    color={transaction.type === 'income' ? 'success' : 'error'}
                    className="font-bold"
                  >
                    {transaction.type === 'income' ? '+' : ''}
                    {formatCurrency(transaction.amount)}
                  </Text>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </AppLayout>
  )
}
