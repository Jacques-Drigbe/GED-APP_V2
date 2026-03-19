import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usersAPI } from '../services/api'
import { Plus, UserCheck, UserX, Shield, Edit2, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const ROLE_STYLES = { admin: 'bg-red-100 text-red-700', editor: 'bg-blue-100 text-blue-700', viewer: 'bg-gray-100 text-gray-600' }
const ROLE_LABELS = { admin: 'Administrateur', editor: 'Éditeur', viewer: 'Lecteur' }

function UserModal({ user: editUser, onClose }) {
  const isEdit = !!editUser
  const [form, setForm] = useState(editUser ? { name: editUser.name, department: editUser.department || '' } : { name: '', email: '', password: '', department: '', role: 'viewer' })
  const queryClient = useQueryClient()

  const { mutate, isPending } = useMutation({
    mutationFn: (data) => isEdit ? usersAPI.update(editUser.id, data) : usersAPI.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['users']); toast.success(isEdit ? 'Utilisateur modifié' : 'Utilisateur créé'); onClose() },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-5">{isEdit ? 'Modifier' : 'Nouvel'} utilisateur</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Nom complet</label>
            <input className="input" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Prénom Nom" />
          </div>
          {!isEdit && <>
            <div>
              <label className="label">E-mail</label>
              <input type="email" className="input" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
            </div>
            <div>
              <label className="label">Mot de passe</label>
              <input type="password" className="input" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} placeholder="Min. 8 caractères" />
            </div>
            <div>
              <label className="label">Rôle</label>
              <select className="input" value={form.role} onChange={e => setForm(f => ({...f, role: e.target.value}))}>
                <option value="viewer">Lecteur</option>
                <option value="editor">Éditeur</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
          </>}
          <div>
            <label className="label">Département</label>
            <input className="input" value={form.department} onChange={e => setForm(f => ({...f, department: e.target.value}))} placeholder="Ex: Finance, RH..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn-secondary flex-1 justify-center" onClick={onClose}>Annuler</button>
            <button className="btn-primary flex-1 justify-center" disabled={!form.name || isPending} onClick={() => mutate(form)}>
              {isPending ? 'En cours...' : isEdit ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const [showModal, setShowModal] = useState(null) // null | user object | 'new'
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['users'], queryFn: () => usersAPI.list().then(r => r.data) })

  const toggleMutation = useMutation({
    mutationFn: (id) => usersAPI.toggleActive(id),
    onSuccess: (res) => { queryClient.invalidateQueries(['users']); toast.success(res.data.message) },
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => usersAPI.assignRole(id, role),
    onSuccess: () => { queryClient.invalidateQueries(['users']); toast.success('Rôle modifié') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => usersAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries(['users']); toast.success('Utilisateur supprimé') },
    onError: (e) => toast.error(e.response?.data?.message || 'Erreur'),
  })

  const users = data?.data ?? []

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Utilisateurs</h1>
          <p className="text-gray-500 text-sm mt-0.5">{users.length} utilisateur(s) enregistré(s)</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal('new')}><Plus size={18} /> Nouvel utilisateur</button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Utilisateur', 'Département', 'Rôle', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="pb-3 px-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? [...Array(4)].map((_, i) => (
                <tr key={i}><td colSpan={5} className="py-3 px-3"><div className="h-8 bg-gray-100 animate-pulse rounded-lg" /></td></tr>
              )) : users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-sm font-bold">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-gray-600">{u.department || '—'}</td>
                  <td className="py-3.5 px-3">
                    <select
                      className="text-xs px-2 py-1 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      value={u.roles?.[0]?.name || 'viewer'}
                      onChange={e => roleMutation.mutate({ id: u.id, role: e.target.value })}
                    >
                      <option value="viewer">Lecteur</option>
                      <option value="editor">Éditeur</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className={clsx('badge', u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                      {u.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setShowModal(u)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-primary-700 transition-colors" title="Modifier"><Edit2 size={14} /></button>
                      <button onClick={() => toggleMutation.mutate(u.id)} className={clsx('p-1.5 rounded-lg transition-colors', u.is_active ? 'hover:bg-red-50 text-gray-500 hover:text-red-600' : 'hover:bg-green-50 text-gray-500 hover:text-green-600')} title={u.is_active ? 'Désactiver' : 'Activer'}>
                        {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                      </button>
                      <button onClick={() => { if(confirm('Supprimer cet utilisateur ?')) deleteMutation.mutate(u.id) }} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-500 hover:text-red-600 transition-colors" title="Supprimer"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && <UserModal user={showModal === 'new' ? null : showModal} onClose={() => setShowModal(null)} />}
    </div>
  )
}
