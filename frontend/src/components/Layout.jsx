import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, FileText, Users, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Layout() {
  const { user, signOut, hasRole } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    signOut()
    toast.success('Logged out.')
    navigate('/login')
  }

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Finance<span>OS</span></div>

        <NavLink to="/"        className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} end>
          <LayoutDashboard size={15} /> Dashboard
        </NavLink>
        <NavLink to="/records" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          <FileText size={15} /> Records
        </NavLink>
        {hasRole('ADMIN') && (
          <NavLink to="/users" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <Users size={15} /> Users
          </NavLink>
        )}

        <div className="sidebar-spacer" />

        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.role?.toLowerCase()}</div>
          </div>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      <main className="main-content fade-in">
        <Outlet />
      </main>
    </div>
  )
}
