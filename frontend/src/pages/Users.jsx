import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { getUsers, createUser, updateUser, deleteUser } from '../services/api'

const EMPTY_FORM = { name: '', email: '', password: '', role: 'VIEWER' }

export default function Users() {
  const [data,    setData]    = useState({ content: [], totalPages: 0, number: 0 })
  const [loading, setLoading] = useState(false)
  const [modal,   setModal]   = useState(null)
  const [form,    setForm]    = useState(EMPTY_FORM)
  const [saving,  setSaving]  = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [errors,  setErrors]  = useState({})
  const [page,    setPage_]   = useState(0)

  const load = async (p = 0) => {
    setLoading(true)
    try   { setData(await getUsers(p)) }
    catch { toast.error('Failed to load users.') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setForm(EMPTY_FORM); setErrors({}); setModal({ mode: 'create' }) }
  const openEdit   = (u) => {
    setForm({ name: u.name, email: u.email, password: '', role: u.role, status: u.status })
    setErrors({})
    setModal({ mode: 'edit', user: u })
  }
  const closeModal = () => setModal(null)
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async (e) => {
    e.preventDefault()
    setErrors({})
    setSaving(true)
    try {
      if (modal.mode === 'create') {
        await createUser(form)
        toast.success('User created.')
      } else {
        const payload = { name: form.name, role: form.role, status: form.status }
        await updateUser(modal.user.id, payload)
        toast.success('User updated.')
      }
      closeModal()
      load(page)
    } catch (err) {
      const data = err.response?.data
      if (data?.fieldErrors) setErrors(data.fieldErrors)
      else toast.error(data?.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this user?')) return
    setDeleting(id)
    try {
      await deleteUser(id)
      toast.success('User deleted.')
      load(page)
    } catch { toast.error('Delete failed.') }
    finally  { setDeleting(null) }
  }

  const roleBadge = (role) => <span className={`badge badge-${role.toLowerCase()}`}>{role}</span>
  const statusBadge = (s) => <span className={`badge badge-${s.toLowerCase()}`}>{s}</span>

  const pages = Array.from({ length: data.totalPages }, (_, i) => i)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={14} /> New User
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>Loading…</td></tr>
              )}
              {!loading && !data.content?.length && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No users found.</td></tr>
              )}
              {!loading && data.content?.map(u => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.name}</td>
                  <td style={{ color: 'var(--muted)' }}>{u.email}</td>
                  <td>{roleBadge(u.role)}</td>
                  <td>{statusBadge(u.status)}</td>
                  <td style={{ color: 'var(--muted)' }}>{u.createdAt?.slice(0, 10)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(u)}
                        style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 4 }}>
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => handleDelete(u.id)} disabled={deleting === u.id}
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 4, opacity: deleting === u.id ? 0.4 : 1 }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data.totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" onClick={() => { setPage_(data.number - 1); load(data.number - 1) }} disabled={data.number === 0}>‹</button>
          {pages.map(p => (
            <button key={p} className={`page-btn${p === data.number ? ' active' : ''}`} onClick={() => { setPage_(p); load(p) }}>
              {p + 1}
            </button>
          ))}
          <button className="page-btn" onClick={() => { setPage_(data.number + 1); load(data.number + 1) }} disabled={data.number >= data.totalPages - 1}>›</button>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{modal.mode === 'create' ? 'New User' : 'Edit User'}</h2>
              <button className="modal-close" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setF('name', e.target.value)} required />
                {errors.name && <p className="error-text">{errors.name}</p>}
              </div>

              {modal.mode === 'create' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input className="form-input" type="email" value={form.email} onChange={e => setF('email', e.target.value)} required />
                    {errors.email && <p className="error-text">{errors.email}</p>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input className="form-input" type="password" value={form.password} onChange={e => setF('password', e.target.value)} minLength={6} required />
                    {errors.password && <p className="error-text">{errors.password}</p>}
                  </div>
                </>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className="form-select" value={form.role} onChange={e => setF('role', e.target.value)}>
                    <option value="VIEWER">Viewer</option>
                    <option value="ANALYST">Analyst</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                {modal.mode === 'edit' && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setF('status', e.target.value)}>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : modal.mode === 'create' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
