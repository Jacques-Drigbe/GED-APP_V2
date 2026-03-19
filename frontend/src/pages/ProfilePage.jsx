import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { authAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { User, Lock, Save } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore()
  const [profile, setProfile] = useState({ name: user?.name || '', department: user?.department || '' })
  const [pwd, setPwd] = useState({ current_password: '', password: '', password_confirmation: '' })

  const profileMutation = useMutation({
    mutationFn: (data) => authAPI.updateProfile(data),
    onSuccess: (res) => { updateUser(res.data); toast.success('Profil mis à jour !') },
  })

  const pwdMutation = useMutation({
    mutationFn: (data) => authAPI.changePassword(data),
    onSuccess: () => { toast.success('Mot de passe modifié !'); setPwd({ current_password: '', password: '', password_confirmation: '' }) },
  })

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Mon profil</h1>
        <p className="text-gray-500 text-sm mt-0.5">Gérez vos informations personnelles</p>
      </div>

      {/* Profile card */}
      <div className="card">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="w-16 h-16 rounded-2xl bg-primary-800 flex items-center justify-center text-white text-2xl font-bold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-bold text-gray-800">{user?.name}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <span className="badge bg-primary-100 text-primary-700 mt-1 capitalize">{user?.roles?.[0]?.name}</span>
          </div>
        </div>

        <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><User size={16} /> Informations personnelles</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Nom complet</label>
            <input className="input" value={profile.name} onChange={e => setProfile(p => ({...p, name: e.target.value}))} />
          </div>
          <div>
            <label className="label">Département</label>
            <input className="input" value={profile.department} onChange={e => setProfile(p => ({...p, department: e.target.value}))} placeholder="Ex: Informatique, Finance..." />
          </div>
          <div>
            <label className="label">E-mail</label>
            <input className="input bg-gray-50" value={user?.email} disabled />
          </div>
          <button className="btn-primary" disabled={profileMutation.isPending} onClick={() => profileMutation.mutate(profile)}>
            <Save size={16} /> {profileMutation.isPending ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
        </div>
      </div>

      {/* Password card */}
      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><Lock size={16} /> Changer le mot de passe</h2>
        <div className="space-y-4">
          {[
            ['current_password', 'Mot de passe actuel'],
            ['password', 'Nouveau mot de passe'],
            ['password_confirmation', 'Confirmer le nouveau mot de passe'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input type="password" className="input" value={pwd[key]} onChange={e => setPwd(p => ({...p, [key]: e.target.value}))} placeholder="••••••••" />
            </div>
          ))}
          <button className="btn-primary" disabled={pwdMutation.isPending || !pwd.current_password || !pwd.password} onClick={() => pwdMutation.mutate(pwd)}>
            <Lock size={16} /> {pwdMutation.isPending ? 'Modification...' : 'Modifier le mot de passe'}
          </button>
        </div>
      </div>
    </div>
  )
}
