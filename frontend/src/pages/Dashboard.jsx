import { useState, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { getDashboard } from '../services/api'
import { format } from 'date-fns'

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const PIE_COLORS = ['#00e5a0','#0077ff','#ffb347','#ff4d6d','#a78bfa','#fb7185','#34d399']

function fmt(n) {
  if (n == null) return '₹0'
  const num = parseFloat(n)
  if (num >= 1_00_000) return `₹${(num / 1_00_000).toFixed(1)}L`
  if (num >= 1_000)    return `₹${(num / 1_000).toFixed(1)}K`
  return `₹${num.toFixed(0)}`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: 'var(--muted)', fontSize: 11, marginBottom: 6 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontSize: 12 }}>{p.name}: {fmt(p.value)}</p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboard().then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: 'var(--muted)', padding: 40 }}>Loading dashboard…</div>
  if (!data)   return <div style={{ color: 'var(--danger)', padding: 40 }}>Failed to load data.</div>

  const trendData = (data.monthlyTrends || []).map(t => ({
    name: `${MONTH_NAMES[t.month - 1]} ${t.year}`,
    income:  parseFloat(t.income  || 0),
    expense: parseFloat(t.expense || 0),
    net:     parseFloat(t.income || 0) - parseFloat(t.expense || 0),
  }))

  const expensePie = (data.expenseByCategory || []).map(c => ({
    name: c.category,
    value: parseFloat(c.total),
  }))

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <span style={{ color: 'var(--muted)', fontSize: 12 }}>{format(new Date(), 'dd MMM yyyy')}</span>
      </div>

      {/* Stat cards */}
      <div className="stats-grid">
        <div className="stat-card income">
          <div className="stat-label">Total Income</div>
          <div className="stat-value income">{fmt(data.totalIncome)}</div>
        </div>
        <div className="stat-card expense">
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value expense">{fmt(data.totalExpenses)}</div>
        </div>
        <div className="stat-card balance">
          <div className="stat-label">Net Balance</div>
          <div className="stat-value balance"
            style={{ color: parseFloat(data.netBalance) >= 0 ? 'var(--accent)' : 'var(--danger)' }}>
            {fmt(data.netBalance)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Recent Entries</div>
          <div className="stat-value" style={{ color: 'var(--accent2)' }}>{data.recentActivity?.length ?? 0}</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="charts-grid">
        {/* Monthly trend */}
        <div className="card">
          <div className="chart-title">Monthly Trend</div>
          {trendData.length === 0
            ? <p style={{ color: 'var(--muted)', fontSize: 12 }}>No data yet.</p>
            : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#00e5a0" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#ff4d6d" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ff4d6d" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={v => fmt(v)} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="income"  stroke="#00e5a0" fill="url(#gIncome)"  strokeWidth={2} name="Income" />
                  <Area type="monotone" dataKey="expense" stroke="#ff4d6d" fill="url(#gExpense)" strokeWidth={2} name="Expense" />
                </AreaChart>
              </ResponsiveContainer>
            )}
        </div>

        {/* Expense by category */}
        <div className="card">
          <div className="chart-title">Expenses by Category</div>
          {expensePie.length === 0
            ? <p style={{ color: 'var(--muted)', fontSize: 12 }}>No data yet.</p>
            : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={expensePie} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                    dataKey="value" paddingAngle={3}>
                    {expensePie.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                  <Legend iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--muted)' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
        </div>
      </div>

      {/* Net bar chart */}
      {trendData.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="chart-title">Net Balance by Month</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={v => fmt(v)} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="net" name="Net" radius={[4,4,0,0]}>
                {trendData.map((d, i) => (
                  <Cell key={i} fill={d.net >= 0 ? '#00e5a0' : '#ff4d6d'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent activity */}
      <div className="card">
        <div className="chart-title" style={{ marginBottom: 14 }}>Recent Activity</div>
        {!data.recentActivity?.length
          ? <p style={{ color: 'var(--muted)', fontSize: 12 }}>No recent records.</p>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th><th>Category</th><th>Type</th><th>Amount</th><th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentActivity.map(r => (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--muted)' }}>{r.date}</td>
                      <td>{r.category}</td>
                      <td><span className={`badge badge-${r.type.toLowerCase()}`}>{r.type}</span></td>
                      <td style={{ color: r.type === 'INCOME' ? 'var(--accent)' : 'var(--danger)', fontWeight: 600 }}>
                        {r.type === 'INCOME' ? '+' : '-'}{fmt(r.amount)}
                      </td>
                      <td style={{ color: 'var(--muted)' }}>{r.createdBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  )
}
