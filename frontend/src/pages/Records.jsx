import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { getRecords, createRecord, updateRecord, deleteRecord } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'

const EMPTY_FORM = { amount: '', type: 'INCOME', category: '', date: format(new Date(), 'yyyy-MM-dd'), notes: '' }

function fmt(n) {
  const num = parseFloat(n)
  return isNaN(num) ? '—' : `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
}

export default function Records() {
  const { hasRole } = useAuth()
  const canWrite  = hasRole('ANALYST', 'ADMIN')
  const canDelete = hasRole('ADMIN')

  const [data,    setData]    = useState({ content: [], totalPages: 0, number: 0 })
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ type: '', category: '', dateFrom: '', dateTo: '', page: 0, size: 15 })
  const [modal,   setModal]   = useState(null)   // null | { mode: 'create'|'edit', record? }
  const [form,    setForm]    = useState(EMPTY_FORM)
  const [saving,  setSaving]  = useState(false)
  const [deleting, setDeleting] = useState(null)

  const load = useCallback(async (f = filters) => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''))
      const res = await getRecords(params)
      setData(res)
    } catch { toast.error('Failed to load records.') }
    finally   { setLoading(false) }
  }, [filters])

  useEffect(() => { load() }, [])

  const setFilter = (k, v) => {
    const next = { ...filters, [k]: v, page: 0 }
    setFilters(next)
    load(next)
  }

  const setPage = (p) => {
    const next = { ...filters, page: p }
    setFilters(next)
    load(next)
  }

  // ── Modal helpers ─────────────────────────────────────────────────────────

  const openCreate = () => { setForm(EMPTY_FORM); setModal({ mode: 'create' }) }
  const openEdit   = (r) => {
    setForm({ amount: r.amount, type: r.type, category: r.category, date: r.date, notes: r.notes || '' })
    setModal({ mode: 'edit', record: r })
  }
  const closeModal = () => setModal(null)

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.amount || !form.category || !form.date) return toast.error('Fill all required fields.')
    setSaving(true)
    try {
      if (modal.mode === 'create') {
        await createRecord({ ...form, amount: parseFloat(form.amount) })
        toast.success('Record created.')
      } else {
        await updateRecord(modal.record.id, { ...form, amount: parseFloat(form.amount) })
        toast.success('Record updated.')
      }
      closeModal()
      load()
    } catch (err) {
      const msg = err.response?.data?.message || 'Save failed.'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    setDeleting(id)
    try {
      await deleteRecord(id)
      toast.success('Record deleted.')
      load()
    } catch { toast.error('Delete failed.') }
    finally  { setDeleting(null) }
  }

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const pages = Array.from({ length: data.totalPages }, (_, i) => i)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Records</h1>
        {canWrite && (
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={14} /> New Record
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <select className="form-select" value={filters.type} onChange={e => setFilter('type', e.target.value)} style={{ width: 130 }}>
          <option value="">All Types</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expense</option>
        </select>
        <input className="form-input" placeholder="Category…" value={filters.category}
          onChange={e => setFilter('category', e.target.value)} style={{ width: 160 }} />
        <input className="form-input" type="date" value={filters.dateFrom}
          onChange={e => setFilter('dateFrom', e.target.value)} style={{ width: 150 }} />
        <input className="form-input" type="date" value={filters.dateTo}
          onChange={e => setFilter('dateTo', e.target.value)} style={{ width: 150 }} />
        <button className="btn btn-secondary" onClick={() => {
          const f = { type: '', category: '', dateFrom: '', dateTo: '', page: 0, size: 15 }
          setFilters(f); load(f)
        }}>Clear</button>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Notes</th>
                <th>Created by</th>
                {(canWrite || canDelete) && <th></th>}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>Loading…</td></tr>
              )}
              {!loading && !data.content?.length && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No records found.</td></tr>
              )}
              {!loading && data.content?.map(r => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--muted)' }}>{r.date}</td>
                  <td>{r.category}</td>
                  <td><span className={`badge badge-${r.type.toLowerCase()}`}>{r.type}</span></td>
                  <td style={{ fontWeight: 600, color: r.type === 'INCOME' ? 'var(--accent)' : 'var(--danger)' }}>
                    {r.type === 'INCOME' ? '+' : '−'}{fmt(r.amount)}
                  </td>
                  <td style={{ color: 'var(--muted)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.notes || '—'}
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{r.createdBy}</td>
                  {(canWrite || canDelete) && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {canWrite && (
                          <button onClick={() => openEdit(r)}
                            style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4 }}>
                            <Pencil size={13} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete(r.id)}
                            disabled={deleting === r.id}
                            style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 4, opacity: deleting === r.id ? 0.4 : 1 }}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" onClick={() => setPage(data.number - 1)} disabled={data.number === 0}>‹</button>
          {pages.map(p => (
            <button key={p} className={`page-btn${p === data.number ? ' active' : ''}`} onClick={() => setPage(p)}>
              {p + 1}
            </button>
          ))}
          <button className="page-btn" onClick={() => setPage(data.number + 1)} disabled={data.number >= data.totalPages - 1}>›</button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{modal.mode === 'create' ? 'New Record' : 'Edit Record'}</h2>
              <button className="modal-close" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input className="form-input" type="number" step="0.01" min="0.01"
                    value={form.amount} onChange={e => setF('amount', e.target.value)} placeholder="0.00" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select className="form-select" value={form.type} onChange={e => setF('type', e.target.value)}>
                    <option value="INCOME">Income</option>
                    <option value="EXPENSE">Expense</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <input className="form-input" value={form.category} onChange={e => setF('category', e.target.value)}
                    placeholder="e.g. Salary, Rent…" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input className="form-input" type="date" value={form.date} onChange={e => setF('date', e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input className="form-input" value={form.notes} onChange={e => setF('notes', e.target.value)} placeholder="Optional note…" />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : modal.mode === 'create' ? 'Create' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
