import { Menu, Bell, Search } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'

export default function Header({ onMenuClick }) {
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const handleSearch = (e) => {
    e.preventDefault()
    if (search.trim()) {
      navigate(`/search?q=${encodeURIComponent(search.trim())}`)
      setSearch('')
    }
  }

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center px-6 gap-4 shadow-sm z-10">
      <button onClick={onMenuClick} className="text-gray-500 hover:text-primary-800 transition-colors p-1.5 rounded-lg hover:bg-gray-100">
        <Menu size={20} />
      </button>

      <form onSubmit={handleSearch} className="flex-1 max-w-md">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un document..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-600 focus:border-transparent focus:bg-white outline-none transition-all"
          />
        </div>
      </form>

      <div className="flex items-center gap-3 ml-auto">
        <button className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-primary-800 transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <NavLink to="/profile">
          <div className="w-8 h-8 rounded-full bg-primary-800 flex items-center justify-center text-white text-sm font-bold cursor-pointer">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        </NavLink>
      </div>
    </header>
  )
}
