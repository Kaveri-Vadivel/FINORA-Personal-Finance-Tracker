import { useEffect, useMemo, useState } from 'react'
import Auth from "./Auth";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  ChartNoAxesCombined,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
  LogOut,
  TrendingUp,
  TrendingDown,
  CircleHelp,
  UserRound,
  LoaderCircle,
  PiggyBank,
  CalendarDays,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'

import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const expenseCategories = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Other',
]

const incomeCategories = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Other',
]

const today = () => {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

const emptyForm = {
  title: '',
  category: 'Food',
  amount: '',
  type: 'expense',
  date: today(),
}

function formatMoney(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

function formatDate(date) {
  return new Date(`${String(date).slice(0, 10)}T12:00:00`)
    .toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
}

function mapTransaction(transaction) {
  return {
    id: transaction._id,
    title: transaction.description || 'Untitled transaction',
    category: transaction.category,
    amount: Number(transaction.amount),
    type: transaction.type,
    date: String(transaction.date).slice(0, 10),
  }
}

async function apiRequest(endpoint, options = {}, token = '') {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }

  return data
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem('finoraToken') || ''
  )
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("finoraUser")) || null;
    } catch {
      return null;
    }
  })

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('finoraUser')) || null
    } catch {
      return null
    }
  })

  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  })

  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [transactions, setTransactions] = useState([])
  const [loadingTransactions, setLoadingTransactions] = useState(false)
  const [pageError, setPageError] = useState('')

  const [activePage, setActivePage] = useState('Overview')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [savingTransaction, setSavingTransaction] = useState(false)

  const [form, setForm] = useState(emptyForm)

  // AUTHENTICATION

  const handleAuth = async (event) => {
    event.preventDefault()

    setAuthError('')
    setAuthLoading(true)

    try {
      const endpoint =
        authMode === 'login' ? '/auth/login' : '/auth/register'

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(authForm),
      })

      localStorage.setItem('finora_token', data.token)
      localStorage.setItem('finora_user', JSON.stringify(data.user))

      setToken(data.token)
      setUser(data.user)
      setAuthForm({ name: '', email: '', password: '' })

    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('finoraToken');
    localStorage.removeItem('finoraUser');

    setToken('');
    setUser(null);
    setCurrentUser(null);
    setTransactions([]);
    setActivePage('Overview');
    setPageError('');
  };

  // LOAD TRANSACTIONS

  useEffect(() => {
    if (!token) return

    let cancelled = false

    const loadTransactions = async () => {
      setLoadingTransactions(true)
      setPageError('')

      try {
        const data = await apiRequest('/transactions', {}, token)

        if (!cancelled) {
          setTransactions(data.map(mapTransaction))
        }
      } catch (error) {
        if (!cancelled) {
          if (
            error.message.toLowerCase().includes('token') ||
            error.message.toLowerCase().includes('authorized')
          ) {
            logout()
          } else {
            setPageError(error.message)
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingTransactions(false)
        }
      }
    }

    loadTransactions()

    return () => {
      cancelled = true
    }
  }, [token])

  // TRANSACTION FORM

  const openAddModal = () => {
    setEditingId(null)
    setForm({ ...emptyForm, date: today() })
    setShowModal(true)
  }

  const openEditModal = (transaction) => {
    setEditingId(transaction.id)

    setForm({
      title: transaction.title,
      category: transaction.category,
      amount: String(transaction.amount),
      type: transaction.type,
      date: transaction.date,
    })

    setShowModal(true)
  }

  const handleTypeChange = (type) => {
    setForm({
      ...form,
      type,
      category: type === 'income' ? 'Salary' : 'Food',
    })
  }

  const saveTransaction = async (event) => {
    event.preventDefault()

    if (Number(form.amount) <= 0) {
      setPageError('Please enter an amount greater than zero.')
      return
    }

    setSavingTransaction(true)
    setPageError('')

    const payload = {
      description: form.title.trim(),
      category: form.category,
      amount: Number(form.amount),
      type: form.type,
      date: form.date,
    }

    try {
      if (editingId) {
        const data = await apiRequest(
          `/transactions/${editingId}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          },
          token
        )

        const updated = mapTransaction(data)

        setTransactions(previous =>
          previous.map(item =>
            item.id === editingId ? updated : item
          )
        )
      } else {
        const data = await apiRequest(
          '/transactions',
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
          token
        )

        setTransactions(previous => [
          mapTransaction(data),
          ...previous,
        ])
      }

      setShowModal(false)
      setEditingId(null)
      setForm({ ...emptyForm, date: today() })

    } catch (error) {
      setPageError(error.message)
    } finally {
      setSavingTransaction(false)
    }
  }

  // DELETE TRANSACTION

  const deleteTransaction = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?'
    )

    if (!confirmed) return

    setPageError('')

    try {
      await apiRequest(
        `/transactions/${id}`,
        { method: 'DELETE' },
        token
      )

      setTransactions(previous =>
        previous.filter(item => item.id !== id)
      )

    } catch (error) {
      setPageError(error.message)
    }
  }

  // DASHBOARD CALCULATIONS

  const income = transactions
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0)

  const expenses = transactions
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0)

  const balance = income - expenses

  const filteredTransactions = useMemo(() => {
    return transactions.filter(item => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        item.title.toLowerCase().includes(searchText) ||
        item.category.toLowerCase().includes(searchText)

      const matchesFilter =
        filter === 'All' || item.type === filter

      return matchesSearch && matchesFilter
    })
  }, [transactions, search, filter])

  const categoryTotals = expenseCategories
    .map(category => ({
      name: category,
      amount: transactions
        .filter(
          item =>
            item.type === 'expense' &&
            item.category === category
        )
        .reduce((sum, item) => sum + item.amount, 0),
    }))
    .filter(item => item.amount > 0)

  const monthlyChartData = useMemo(() => {
    const months = []

    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setDate(1)
      date.setMonth(date.getMonth() - i)

      const year = date.getFullYear()
      const month = date.getMonth()

      const monthTransactions = transactions.filter(item => {
        const transactionDate = new Date(
          `${item.date}T12:00:00`
        )

        return (
          transactionDate.getFullYear() === year &&
          transactionDate.getMonth() === month
        )
      })

      months.push({
        month: date.toLocaleDateString('en-IN', {
          month: 'short',
        }),
        Income: monthTransactions
          .filter(item => item.type === 'income')
          .reduce((sum, item) => sum + item.amount, 0),
        Expenses: monthTransactions
          .filter(item => item.type === 'expense')
          .reduce((sum, item) => sum + item.amount, 0),
      })
    }

    return months
  }, [transactions])

  // AUTH SCREEN
  if (!currentUser) {
    return (
      <Auth
        onLogin={(loggedInUser) => {
          setCurrentUser(loggedInUser);
          setUser(loggedInUser);
          setToken(localStorage.getItem('finoraToken') || '');
        }}
      />
    );
  }

  // DASHBOARD

  const navigation = [
    { name: 'Overview', icon: <LayoutDashboard size={19} /> },
    { name: 'Transactions', icon: <ArrowLeftRight size={19} /> },
    { name: 'Budgets', icon: <Wallet size={19} /> },
    { name: 'Analytics', icon: <ChartNoAxesCombined size={19} /> },
  ]

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">F</div>
          <span>finora<span className="brand-dot">.</span></span>
        </div>

        <p className="menu-label">MENU</p>

        <nav>
          {navigation.map(item => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={18} />
            </div>
            <h4>Need help?</h4>
            <p>We're here to help you manage your money.</p>
            <button onClick={() => alert('Help center coming soon!')}>
              Get support →
            </button>
          </div>

          <div className="profile">
            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>

            <div className="profile-details">
              <h4>{user.name}</h4>
              <p>{user.email}</p>
            </div>

            <button
              className="logout-button"
              title="Log out"
              onClick={logout}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Pages / {activePage}</p>
            <h2>{activePage}</h2>
          </div>

          <div className="topbar-right">
            <span className="today-date">
              <CalendarDays size={14} />
              {new Date().toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>

            <button className="add-button" onClick={openAddModal}>
              <Plus size={16} /> Add Transaction
            </button>
          </div>
        </header>

        {pageError && (
          <div className="error-message page-error">
            {pageError}
            <button onClick={() => setPageError('')}>
              <X size={16} />
            </button>
          </div>
        )}

        {loadingTransactions ? (
          <div className="loading-state">
            <LoaderCircle className="spin" size={30} />
            <p>Loading your transactions...</p>
          </div>
        ) : (
          <>
            {activePage === 'Overview' && (
              <>
                <section className="welcome-section">
                  <div>
                    <h1>Welcome back, {user.name}! 👋</h1>
                    <p>
                      Here's what's happening with your finances today.
                    </p>
                  </div>

                  <div className="welcome-decoration">
                    <Wallet size={65} />
                  </div>
                </section>

                <section className="summary-grid">
                  <SummaryCard
                    title="Total Balance"
                    amount={balance}
                    note="Your available balance"
                    icon={<Wallet size={18} />}
                    variant="balance"
                  />

                  <SummaryCard
                    title="Total Income"
                    amount={income}
                    note="Money received"
                    icon={<TrendingUp size={18} />}
                    variant="income"
                  />

                  <SummaryCard
                    title="Total Expenses"
                    amount={expenses}
                    note="Money spent"
                    icon={<TrendingDown size={18} />}
                    variant="expense"
                  />

                  <SummaryCard
                    title="Transactions"
                    amount={transactions.length}
                    note="Total recorded transactions"
                    icon={<ArrowLeftRight size={18} />}
                    isCount
                  />
                </section>

                <section className="charts-grid">
                  <div className="panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Financial Overview</h3>
                        <p>Income and expenses over six months</p>
                      </div>
                      <span className="period-label">6 Months</span>
                    </div>

                    <div className="chart-legend">
                      <span>
                        <i className="legend-dot income-dot"></i>
                        Income
                      </span>
                      <span>
                        <i className="legend-dot expense-dot"></i>
                        Expenses
                      </span>
                    </div>

                    <div className="real-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyChartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                          />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip
                            formatter={value => formatMoney(value)}
                          />
                          <Bar
                            dataKey="Income"
                            fill="#6658df"
                            radius={[5, 5, 0, 0]}
                          />
                          <Bar
                            dataKey="Expenses"
                            fill="#b8b0ff"
                            radius={[5, 5, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="panel category-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Expense Breakdown</h3>
                        <p>Where your money goes</p>
                      </div>
                    </div>

                    {categoryTotals.length > 0 ? (
                      <>
                        <div className="category-total">
                          <h2>{formatMoney(expenses)}</h2>
                          <p>Total expenses</p>
                        </div>

                        <div className="category-list">
                          {categoryTotals.map((item, index) => (
                            <div
                              className="category-item"
                              key={item.name}
                            >
                              <div className="category-info">
                                <span
                                  className={`category-dot dot-${index % 5}`}
                                ></span>
                                {item.name}
                              </div>
                              <strong>{formatMoney(item.amount)}</strong>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="empty-message">
                        Add expenses to see your breakdown.
                      </p>
                    )}
                  </div>
                </section>

                <TransactionSection
                  transactions={filteredTransactions}
                  search={search}
                  setSearch={setSearch}
                  filter={filter}
                  setFilter={setFilter}
                  onDelete={deleteTransaction}
                  onEdit={openEditModal}
                />
              </>
            )}

            {activePage === 'Transactions' && (
              <section className="page-panel">
                <h1>All Transactions</h1>
                <p>Track and manage your income and expenses.</p>

                <TransactionSection
                  transactions={filteredTransactions}
                  search={search}
                  setSearch={setSearch}
                  filter={filter}
                  setFilter={setFilter}
                  onDelete={deleteTransaction}
                  onEdit={openEditModal}
                />
              </section>
            )}

            {activePage === 'Budgets' && (
              <section className="page-panel">
                <h1>Budgets</h1>
                <p>Plan your spending and stay within your limits.</p>

                <div className="coming-soon">
                  <PiggyBank size={45} />
                  <h3>Budget planning is coming soon!</h3>
                  <p>
                    We'll build monthly budgets and spending alerts here.
                  </p>
                </div>
              </section>
            )}

            {activePage === 'Analytics' && (
              <section className="page-panel">
                <h1>Financial Analytics</h1>
                <p>Understand your financial habits.</p>

                <div className="analytics-cards">
                  <SummaryCard
                    title="Total Income"
                    amount={income}
                    variant="income"
                  />
                  <SummaryCard
                    title="Total Expenses"
                    amount={expenses}
                    variant="expense"
                  />
                  <SummaryCard
                    title="Net Savings"
                    amount={balance}
                    variant="balance"
                  />
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <div
            className="transaction-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>
                  {editingId ? 'Edit Transaction' : 'Add Transaction'}
                </h2>
                <p>Record your income or expenses.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowModal(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveTransaction}>
              <label>Transaction Type</label>

              <div className="type-toggle">
                <button
                  type="button"
                  className={
                    form.type === 'income' ? 'income-selected' : ''
                  }
                  onClick={() => handleTypeChange('income')}
                >
                  Income
                </button>

                <button
                  type="button"
                  className={
                    form.type === 'expense' ? 'expense-selected' : ''
                  }
                  onClick={() => handleTypeChange('expense')}
                >
                  Expense
                </button>
              </div>

              <label>Description</label>
              <input
                required
                maxLength={100}
                placeholder="e.g. Grocery shopping"
                value={form.title}
                onChange={event =>
                  setForm({ ...form, title: event.target.value })
                }
              />

              <label>Amount (₹)</label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter amount"
                value={form.amount}
                onChange={event =>
                  setForm({ ...form, amount: event.target.value })
                }
              />

              <label>Category</label>
              <select
                value={form.category}
                onChange={event =>
                  setForm({ ...form, category: event.target.value })
                }
              >
                {(form.type === 'income'
                  ? incomeCategories
                  : expenseCategories
                ).map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <label>Date</label>
              <input
                required
                type="date"
                value={form.date}
                onChange={event =>
                  setForm({ ...form, date: event.target.value })
                }
              />

              <button
                className="submit-button"
                type="submit"
                disabled={savingTransaction}
              >
                {savingTransaction
                  ? 'Saving...'
                  : editingId
                    ? 'Update Transaction'
                    : 'Save Transaction'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function SummaryCard({
  title,
  amount,
  note,
  icon,
  variant = '',
  isCount = false,
}) {
  return (
    <div className={`summary-card ${variant}-card`}>
      <div className="card-top">
        <span>{title}</span>
        <span className={`card-icon ${variant}-icon`}>
          {icon}
        </span>
      </div>

      <h2>{isCount ? amount : formatMoney(amount)}</h2>

      {note && (
        <p
          className={`card-note ${
            variant === 'income'
              ? 'positive'
              : variant === 'expense'
                ? 'negative'
                : ''
          }`}
        >
          {note}
        </p>
      )}
    </div>
  )
}

function TransactionSection({
  transactions,
  search,
  setSearch,
  filter,
  setFilter,
  onDelete,
  onEdit,
}) {
  return (
    <section className="panel transactions-panel">
      <div className="panel-heading transaction-heading">
        <div>
          <h3>Recent Transactions</h3>
          <p>Your latest financial activities</p>
        </div>

        <div className="transaction-controls">
          <div className="search-wrapper">
            <Search size={15} />
            <input
              className="search-input"
              placeholder="Search transactions..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={event => setFilter(event.target.value)}
          >
            <option value="All">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>DESCRIPTION</th>
              <th>CATEGORY</th>
              <th>DATE</th>
              <th>TYPE</th>
              <th>AMOUNT</th>
              <th>ACTION</th>
            </tr>
          </thead>

          <tbody>
            {transactions.map(item => (
              <tr key={item.id}>
                <td className="transaction-name">
                  {item.title}
                </td>

                <td>{item.category}</td>
                <td>{formatDate(item.date)}</td>

                <td>
                  <span className={`type-badge ${item.type}`}>
                    {item.type}
                  </span>
                </td>

                <td
                  className={
                    item.type === 'income'
                      ? 'amount-income'
                      : 'amount-expense'
                  }
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatMoney(item.amount)}
                </td>

                <td className="action-buttons">
                  <button
                    className="edit-button"
                    title="Edit transaction"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="delete-button"
                    title="Delete transaction"
                    onClick={() => onDelete(item.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {transactions.length === 0 && (
          <div className="empty-message">
            {search || filter !== 'All'
              ? 'No matching transactions found.'
              : 'No transactions yet. Add your first transaction!'}
          </div>
        )}
      </div>
    </section>
  )
}

export default App