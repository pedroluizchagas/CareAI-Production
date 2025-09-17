'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, formatDate } from '@/lib/utils'
import apiClient, {
  Transaction as ApiTransaction,
  Budget as ApiBudget,
} from '@/lib/api-client'
import {
  PlusIcon,
  BanknotesIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CreditCardIcon,
  ShoppingBagIcon,
  HomeIcon,
  TruckIcon,
  HeartIcon,
  AcademicCapIcon,
  TrashIcon,
  PencilIcon,
  XMarkIcon,
  FunnelIcon,
  CalendarIcon,
  EyeIcon,
  DocumentTextIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline'

interface Transaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  description: string
  category: string
  date: string
  recurring: boolean
  recurring_type?: string
  created_at: string
  updated_at: string
  user_id: string
}

interface Budget {
  id: string
  category: string
  limit_amount: number
  spent: number
  remaining: number
  period: 'monthly' | 'weekly'
  created_at: string
  updated_at: string
  user_id: string
}

interface TransactionFormData {
  type: 'income' | 'expense'
  amount: number
  description: string
  category: string
  date: string
  recurring: boolean
  recurringType: 'monthly' | 'weekly' | 'daily'
}

const incomeCategories = [
  {
    id: 'salary',
    label: 'Salário',
    icon: BanknotesIcon,
    color: 'text-green-500',
  },
  {
    id: 'freelance',
    label: 'Freelance',
    icon: DocumentTextIcon,
    color: 'text-blue-500',
  },
  {
    id: 'investments',
    label: 'Investimentos',
    icon: ChartBarIcon,
    color: 'text-purple-500',
  },
  { id: 'bonus', label: 'Bônus', icon: TrophyIcon, color: 'text-yellow-500' },
  {
    id: 'other_income',
    label: 'Outros',
    icon: PlusIcon,
    color: 'text-gray-500',
  },
]

const expenseCategories = [
  { id: 'housing', label: 'Moradia', icon: HomeIcon, color: 'text-blue-500' },
  {
    id: 'food',
    label: 'Alimentação',
    icon: ShoppingBagIcon,
    color: 'text-orange-500',
  },
  {
    id: 'transport',
    label: 'Transporte',
    icon: TruckIcon,
    color: 'text-red-500',
  },
  { id: 'health', label: 'Saúde', icon: HeartIcon, color: 'text-pink-500' },
  {
    id: 'education',
    label: 'Educação',
    icon: AcademicCapIcon,
    color: 'text-indigo-500',
  },
  {
    id: 'entertainment',
    label: 'Lazer',
    icon: CalendarIcon,
    color: 'text-purple-500',
  },
  {
    id: 'shopping',
    label: 'Compras',
    icon: CreditCardIcon,
    color: 'text-yellow-500',
  },
  {
    id: 'other_expense',
    label: 'Outros',
    icon: PlusIcon,
    color: 'text-gray-500',
  },
]

export default function Finances() {
  const [transactions, setTransactions] = useState<ApiTransaction[]>([])
  const [budgets, setBudgets] = useState<ApiBudget[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<
    ApiTransaction[]
  >([])
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [periodFilter, setPeriodFilter] = useState<'week' | 'month' | 'year'>(
    'month'
  )
  const [showForm, setShowForm] = useState(false)
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedTransaction, setSelectedTransaction] =
    useState<ApiTransaction | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<TransactionFormData>({
    type: 'expense',
    amount: 0,
    description: '',
    category: 'food',
    date: new Date().toISOString().split('T')[0],
    recurring: false,
    recurringType: 'monthly',
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [transactions, filter, categoryFilter, periodFilter])

  const loadData = async () => {
    setIsLoading(true)
    try {
      console.log('Carregando dados financeiros da API...')

      const [transactionsRes, budgetsRes] = await Promise.all([
        apiClient.getTransactions(),
        apiClient.getBudgets(),
      ])

      if (transactionsRes.data) {
        console.log('Transacoes carregadas:', transactionsRes.data.length)
        setTransactions(transactionsRes.data)
      }

      if (budgetsRes.data) {
        console.log('Orcamentos carregados:', budgetsRes.data.length)
        setBudgets(budgetsRes.data)
      }
      //   const data = await transactionsRes.json()
      //   setTransactions(data.transactions || [])
      // }

      // if (budgetsRes.ok) {
      //   const data = await budgetsRes.json()
      //   setBudgets(data.budgets || [])
      // }

      // Por enquanto, sem dados mock - arrays vazios
      setTransactions([])
      setBudgets([])
    } catch (error) {
      console.error('Erro ao carregar dados financeiros:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = transactions

    // Filtro por tipo
    if (filter !== 'all') {
      filtered = filtered.filter((transaction) => transaction.type === filter)
    }

    // Filtro por categoria
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(
        (transaction) => transaction.category === categoryFilter
      )
    }

    // Filtro por período
    const now = new Date()
    const startOfPeriod = new Date()

    if (periodFilter === 'week') {
      startOfPeriod.setDate(now.getDate() - 7)
    } else if (periodFilter === 'month') {
      startOfPeriod.setMonth(now.getMonth() - 1)
    } else if (periodFilter === 'year') {
      startOfPeriod.setFullYear(now.getFullYear() - 1)
    }

    filtered = filtered.filter(
      (transaction) => new Date(transaction.date) >= startOfPeriod
    )

    // Ordenar por data (mais recente primeiro)
    filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )

    setFilteredTransactions(filtered)
  }

  const handleCreateTransaction = async () => {
    if (!formData.description.trim() || formData.amount <= 0) {
      alert('Descrição e valor são obrigatórios')
      return
    }

    try {
      // Aqui será integrado com a API real
      // const response = await fetch('/api/finances/transactions', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     type: formData.type,
      //     amount: formData.amount,
      //     description: formData.description,
      //     category: formData.category,
      //     date: formData.date,
      //     recurring: formData.recurring,
      //     recurringType: formData.recurringType,
      //     userId: 'user_1',
      //   }),
      // })

      // Simulação de criação
      const newTransaction: Transaction = {
        id: crypto.randomUUID(),
        type: formData.type,
        amount: formData.amount,
        description: formData.description,
        category: formData.category,
        date: formData.date,
        recurring: formData.recurring,
        recurringType: formData.recurringType,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: 'user_1',
      }

      setTransactions((prev) => [...prev, newTransaction])
      resetForm()
      setShowForm(false)
    } catch (error) {
      console.error('Erro ao criar transação:', error)
      alert('Erro ao criar transação')
    }
  }

  const handleUpdateTransaction = async () => {
    if (
      !selectedTransaction ||
      !formData.description.trim() ||
      formData.amount <= 0
    )
      return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/finances/transactions/${selectedTransaction.id}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     type: formData.type,
      //     amount: formData.amount,
      //     description: formData.description,
      //     category: formData.category,
      //     date: formData.date,
      //     recurring: formData.recurring,
      //     recurringType: formData.recurringType,
      //   }),
      // })

      // Simulação de atualização
      const updatedTransaction: Transaction = {
        ...selectedTransaction,
        type: formData.type,
        amount: formData.amount,
        description: formData.description,
        category: formData.category,
        date: formData.date,
        recurring: formData.recurring,
        recurringType: formData.recurringType,
        updatedAt: new Date().toISOString(),
      }

      setTransactions((prev) =>
        prev.map((transaction) =>
          transaction.id === selectedTransaction.id
            ? updatedTransaction
            : transaction
        )
      )
      resetForm()
      setShowForm(false)
      setIsEditMode(false)
      setSelectedTransaction(null)
    } catch (error) {
      console.error('Erro ao atualizar transação:', error)
      alert('Erro ao atualizar transação')
    }
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta transação?')) return

    try {
      // Aqui será integrado com a API real
      // const response = await fetch(`/api/finances/transactions/${transactionId}`, {
      //   method: 'DELETE',
      // })

      // Simulação de exclusão
      setTransactions((prev) =>
        prev.filter((transaction) => transaction.id !== transactionId)
      )
    } catch (error) {
      console.error('Erro ao excluir transação:', error)
      alert('Erro ao excluir transação')
    }
  }

  const startEditTransaction = (transaction: Transaction) => {
    setSelectedTransaction(transaction)
    setFormData({
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      category: transaction.category,
      date: transaction.date,
      recurring: transaction.recurring,
      recurringType: transaction.recurringType || 'monthly',
    })
    setIsEditMode(true)
    setShowForm(true)
  }

  const resetForm = () => {
    setFormData({
      type: 'expense',
      amount: 0,
      description: '',
      category: 'food',
      date: new Date().toISOString().split('T')[0],
      recurring: false,
      recurringType: 'monthly',
    })
    setSelectedTransaction(null)
    setIsEditMode(false)
  }

  const getFinancialStats = () => {
    const income = filteredTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)

    const expenses = filteredTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    const balance = income - expenses
    const totalTransactions = filteredTransactions.length

    return { income, expenses, balance, totalTransactions }
  }

  const getCategoryStats = () => {
    const categoryTotals: { [key: string]: number } = {}

    filteredTransactions.forEach((transaction) => {
      if (!categoryTotals[transaction.category]) {
        categoryTotals[transaction.category] = 0
      }
      categoryTotals[transaction.category] += transaction.amount
    })

    return Object.entries(categoryTotals)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)
  }

  const getCategoryIcon = (categoryId: string) => {
    const category = [...incomeCategories, ...expenseCategories].find(
      (c) => c.id === categoryId
    )
    return category?.icon || PlusIcon
  }

  const getCategoryColor = (categoryId: string) => {
    const category = [...incomeCategories, ...expenseCategories].find(
      (c) => c.id === categoryId
    )
    return category?.color || 'text-gray-500'
  }

  const stats = getFinancialStats()
  const categoryStats = getCategoryStats()

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/10 rounded-lg w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-white/10 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <BanknotesIcon className="w-8 h-8 text-green-400" />
            Finanças
          </h1>
          <p className="text-white/70 mt-1">
            Controle suas receitas e despesas
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowBudgetForm(true)}
            className="btn-secondary"
          >
            <ChartBarIcon className="w-5 h-5 mr-2" />
            Orçamento
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <PlusIcon className="w-5 h-5 mr-2" />
            Nova Transação
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Receitas</p>
              <p className="text-2xl font-bold text-green-400">
                {formatCurrency(stats.income)}
              </p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
              <ArrowTrendingUpIcon className="w-5 h-5 text-green-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Despesas</p>
              <p className="text-2xl font-bold text-red-400">
                {formatCurrency(stats.expenses)}
              </p>
            </div>
            <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
              <ArrowTrendingDownIcon className="w-5 h-5 text-red-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Saldo</p>
              <p
                className={`text-2xl font-bold ${
                  stats.balance >= 0 ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {formatCurrency(stats.balance)}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                stats.balance >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
              }`}
            >
              <BanknotesIcon
                className={`w-5 h-5 ${
                  stats.balance >= 0 ? 'text-green-400' : 'text-red-400'
                }`}
              />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Transações</p>
              <p className="text-2xl font-bold text-white">
                {stats.totalTransactions}
              </p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <DocumentTextIcon className="w-5 h-5 text-blue-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 rounded-2xl">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-5 h-5 text-white/70" />
              <span className="text-white/70 text-sm">Filtros:</span>
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="input-dark py-2 px-3 text-sm"
            >
              <option value="all">Todas</option>
              <option value="income">Receitas</option>
              <option value="expense">Despesas</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-dark py-2 px-3 text-sm"
            >
              <option value="all">Todas as categorias</option>
              <optgroup label="Receitas">
                {incomeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Despesas">
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </optgroup>
            </select>

            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as any)}
              className="input-dark py-2 px-3 text-sm"
            >
              <option value="week">Última semana</option>
              <option value="month">Último mês</option>
              <option value="year">Último ano</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transactions List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4">
              Transações Recentes
            </h3>

            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12">
                <BanknotesIcon className="w-16 h-16 text-white/30 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">
                  {transactions.length === 0
                    ? 'Nenhuma transação registrada'
                    : 'Nenhuma transação encontrada'}
                </h3>
                <p className="text-white/70 mb-6">
                  {transactions.length === 0
                    ? 'Comece registrando suas receitas e despesas.'
                    : 'Tente ajustar os filtros para encontrar suas transações.'}
                </p>
                <button
                  onClick={() => setShowForm(true)}
                  className="btn-primary"
                >
                  <PlusIcon className="w-5 h-5 mr-2" />
                  Primeira Transação
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTransactions.map((transaction) => {
                  const Icon = getCategoryIcon(transaction.category)
                  const colorClass = getCategoryColor(transaction.category)

                  return (
                    <div key={transaction.id} className="task-item group">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-10 h-10 rounded-full bg-white/10 flex items-center justify-center`}
                        >
                          <Icon className={`w-5 h-5 ${colorClass}`} />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-white">
                                {transaction.description}
                              </h4>
                              <p className="text-sm text-white/70 flex items-center gap-2">
                                <span className="capitalize">
                                  {[
                                    ...incomeCategories,
                                    ...expenseCategories,
                                  ].find((c) => c.id === transaction.category)
                                    ?.label || transaction.category}
                                </span>
                                <CalendarIcon className="w-4 h-4" />
                                {formatDate(new Date(transaction.date))}
                                {transaction.recurring && (
                                  <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded-full">
                                    Recorrente
                                  </span>
                                )}
                              </p>
                            </div>

                            <div className="flex items-center gap-4">
                              <span
                                className={`text-lg font-semibold ${
                                  transaction.type === 'income'
                                    ? 'text-green-400'
                                    : 'text-red-400'
                                }`}
                              >
                                {transaction.type === 'income' ? '+' : '-'}
                                {formatCurrency(transaction.amount)}
                              </span>

                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() =>
                                    startEditTransaction(transaction)
                                  }
                                  className="p-1 rounded text-white/50 hover:text-white"
                                >
                                  <PencilIcon className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() =>
                                    handleDeleteTransaction(transaction.id)
                                  }
                                  className="p-1 rounded text-white/50 hover:text-red-400"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Categories Summary */}
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4">
              Categorias - Top 5
            </h3>

            {categoryStats.length === 0 ? (
              <p className="text-white/50 text-sm text-center py-8">
                Nenhuma categoria encontrada
              </p>
            ) : (
              <div className="space-y-3">
                {categoryStats.map(({ category, total }) => {
                  const Icon = getCategoryIcon(category)
                  const colorClass = getCategoryColor(category)
                  const categoryLabel =
                    [...incomeCategories, ...expenseCategories].find(
                      (c) => c.id === category
                    )?.label || category

                  return (
                    <div
                      key={category}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-5 h-5 ${colorClass}`} />
                        <span className="text-white/70 text-sm">
                          {categoryLabel}
                        </span>
                      </div>
                      <span className="text-white font-medium">
                        {formatCurrency(total)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="glass-card p-4 rounded-2xl">
            <h3 className="text-lg font-semibold text-white mb-4">
              Ações Rápidas
            </h3>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setFormData((prev) => ({ ...prev, type: 'income' }))
                  setShowForm(true)
                }}
                className="w-full btn-ghost text-left justify-start"
              >
                <ArrowTrendingUpIcon className="w-5 h-5 text-green-400 mr-3" />
                Adicionar Receita
              </button>

              <button
                onClick={() => {
                  setFormData((prev) => ({ ...prev, type: 'expense' }))
                  setShowForm(true)
                }}
                className="w-full btn-ghost text-left justify-start"
              >
                <ArrowTrendingDownIcon className="w-5 h-5 text-red-400 mr-3" />
                Adicionar Despesa
              </button>

              <button
                onClick={() => setShowBudgetForm(true)}
                className="w-full btn-ghost text-left justify-start"
              >
                <ChartBarIcon className="w-5 h-5 text-blue-400 mr-3" />
                Gerenciar Orçamento
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div
            className="modal-content max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">
                {isEditMode ? 'Editar Transação' : 'Nova Transação'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-white/70 hover:text-white"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, type: 'income' }))
                  }
                  className={`p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'income'
                      ? 'border-green-500 bg-green-500/20'
                      : 'border-white/20 hover:border-green-500/50'
                  }`}
                >
                  <ArrowTrendingUpIcon className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <p className="text-white font-medium">Receita</p>
                </button>

                <button
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, type: 'expense' }))
                  }
                  className={`p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'expense'
                      ? 'border-red-500 bg-red-500/20'
                      : 'border-white/20 hover:border-red-500/50'
                  }`}
                >
                  <ArrowTrendingDownIcon className="w-8 h-8 text-red-400 mx-auto mb-2" />
                  <p className="text-white font-medium">Despesa</p>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Valor *
                  </label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        amount: Number(e.target.value),
                      }))
                    }
                    className="input-dark w-full"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-white/70 text-sm font-medium mb-2">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="input-dark w-full"
                  />
                </div>
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Descrição *
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="input-dark w-full"
                  placeholder="Ex: Salário, Supermercado, etc."
                />
              </div>

              <div>
                <label className="block text-white/70 text-sm font-medium mb-2">
                  Categoria
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="input-dark w-full"
                >
                  {formData.type === 'income' ? (
                    <>
                      {incomeCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </>
                  ) : (
                    <>
                      {expenseCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.recurring}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        recurring: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-white/70 text-sm">
                    Transação recorrente
                  </span>
                </label>

                {formData.recurring && (
                  <select
                    value={formData.recurringType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        recurringType: e.target.value as any,
                      }))
                    }
                    className="input-dark py-2 px-3 text-sm"
                  >
                    <option value="monthly">Mensal</option>
                    <option value="weekly">Semanal</option>
                    <option value="daily">Diária</option>
                  </select>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={
                  isEditMode ? handleUpdateTransaction : handleCreateTransaction
                }
                className="btn-primary flex-1"
              >
                {isEditMode ? 'Atualizar' : 'Criar'} Transação
              </button>
              <button
                onClick={() => {
                  setShowForm(false)
                  resetForm()
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
