import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { FileStack, Eye, EyeOff, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPwd, setShowPwd] = useState(false)
  const { login, loading } = useAuthStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    await login(form)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px'}} />

      <div className="relative w-full max-w-md animate-slide-up">
        {/* Logo card */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <FileStack size={32} className="text-primary-800" />
          </div>
          <h1 className="text-3xl font-bold text-white">GED IVOPREST</h1>
          <p className="text-primary-200 mt-1">Gestion Électronique de Documents</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Connexion à votre espace</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Adresse e-mail</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email" required
                  value={form.email}
                  onChange={e => setForm(f => ({...f, email: e.target.value}))}
                  placeholder="admin@ged-ivoprest.ci"
                  className="input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="label">Mot de passe</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPwd ? 'text' : 'password'} required
                  value={form.password}
                  onChange={e => setForm(f => ({...f, password: e.target.value}))}
                  placeholder="••••••••"
                  className="input pl-9 pr-10"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 disabled:opacity-60 disabled:cursor-not-allowed">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion...
                </span>
              ) : 'Se connecter'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-gray-50 rounded-xl">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Comptes de démonstration</p>
            <div className="space-y-1 text-xs text-gray-600 font-mono">
              <p><span className="text-primary-700 font-semibold">Admin:</span> admin@ged-ivoprest.ci</p>
              <p><span className="text-blue-600 font-semibold">Éditeur:</span> editeur@ged-ivoprest.ci</p>
              <p><span className="text-gray-500 font-semibold">Lecteur:</span> lecteur@ged-ivoprest.ci</p>
              <p className="text-gray-400 mt-1">Mot de passe: <span className="font-semibold">password</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
