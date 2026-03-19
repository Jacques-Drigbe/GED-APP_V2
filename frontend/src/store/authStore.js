import { create } from 'zustand'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('ged_user') || 'null'),
  token: localStorage.getItem('ged_token'),
  loading: false,

  login: async (credentials) => {
    set({ loading: true })
    try {
      const { data } = await authAPI.login(credentials)
      localStorage.setItem('ged_token', data.token)
      localStorage.setItem('ged_user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, loading: false })
      toast.success(`Bienvenue, ${data.user.name} !`)
      return true
    } catch (err) {
      set({ loading: false })
      return false
    }
  },

  logout: async () => {
    try { await authAPI.logout() } catch {}
    localStorage.removeItem('ged_token')
    localStorage.removeItem('ged_user')
    set({ user: null, token: null })
    toast.success('Déconnexion réussie')
  },

  updateUser: (user) => {
    localStorage.setItem('ged_user', JSON.stringify(user))
    set({ user })
  },

  isAdmin: () => get().user?.roles?.some(r => r.name === 'admin') ?? false,
  isEditor: () => get().user?.roles?.some(r => r.name === 'editor' || r.name === 'admin') ?? false,
  isAuthenticated: () => !!get().token,
}))
