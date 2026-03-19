import { NavLink, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { LayoutDashboard, Files, FolderOpen, GitBranch, Users, Activity, Search, LogOut, FileStack } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Tableau de bord', exact: true },
  { to: '/documents', icon: Files, label: 'Documents' },
  { to: '/folders', icon: FolderOpen, label: 'Dossiers' },
  { to: '/workflows', icon: GitBranch, label: 'Workflows' },
  { to: '/search', icon: Search, label: 'Recherche' },
  { to: '/activity', icon: Activity, label: "Journal d'audit" },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout, isAdmin } = useAuthStore()
  const location = useLocation()
  return (
    <>
      {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={onClose} />}
      <aside className={clsx(
        'fixed lg:static inset-y-0 left-0 z-30 flex flex-col bg-primary-900 text-white transition-all duration-300 ease-in-out',
        open ? 'w-64' : 'w-0 lg:w-16 overflow-hidden'
      )}>
        <div className="flex items-center h-16 px-4 border-b border-primary-800 gap-3">
          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
            <FileStack size={18} className="text-primary-800" />
          </div>
          {open && (
            <div className="animate-fade-in">
              <p className="font-bold text-sm leading-tight">GED</p>
              <p className="text-primary-300 text-xs">IVOPREST</p>
            </div>
          )}
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, exact }) => {
            const active = exact ? location.pathname === to : location.pathname.startsWith(to)
            return (
              <NavLink key={to} to={to} className={clsx('sidebar-link', active ? 'bg-white/15 text-white' : 'text-primary-200 hover:bg-white/10 hover:text-white')}>
                <Icon size={18} className="flex-shrink-0" />
                {open && <span className="animate-fade-in">{label}</span>}
              </NavLink>
            )
          })}

          {isAdmin() && (
            <>
              {open && <div className="px-4 pt-4 pb-2 text-xs font-semibold text-primary-400 uppercase tracking-wider">Administration</div>}
              <NavLink to="/users" className={clsx('sidebar-link', location.pathname.startsWith('/users') ? 'bg-white/15 text-white' : 'text-primary-200 hover:bg-white/10 hover:text-white')}>
                <Users size={18} className="flex-shrink-0" />
                {open && <span className="animate-fade-in">Utilisateurs</span>}
              </NavLink>
            </>
          )}
        </nav>

        <div className="border-t border-primary-800 p-3 space-y-1">
          <NavLink to="/profile" className="sidebar-link text-primary-200 hover:bg-white/10 hover:text-white">
            <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            {open && (
              <div className="animate-fade-in min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-primary-300 capitalize">{user?.roles?.[0]?.name}</p>
              </div>
            )}
          </NavLink>
          <button onClick={logout} className="sidebar-link text-primary-200 hover:bg-red-500/20 hover:text-red-300 w-full">
            <LogOut size={18} className="flex-shrink-0" />
            {open && <span className="animate-fade-in">Déconnexion</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
