import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { foldersAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { Plus, FolderOpen, Folder, ChevronRight, Trash2, Files } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

function NewFolderModal({ onClose, parentId }) {
  const [form, setForm] = useState({ name: '', description: '', color: '#2E7D32' })
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: (data) => foldersAPI.create({ ...data, parent_id: parentId }),
    onSuccess: () => { queryClient.invalidateQueries(['folders']); toast.success('Dossier créé !'); onClose() },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-5">Nouveau dossier</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Nom *</label>
            <input className="input" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="Nom du dossier" />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} placeholder="Optionnel..." />
          </div>
          <div>
            <label className="label">Couleur</label>
            <input type="color" className="h-10 w-full rounded-xl border border-gray-200 cursor-pointer" value={form.color} onChange={e => setForm(f => ({...f, color: e.target.value}))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn-secondary flex-1 justify-center" onClick={onClose}>Annuler</button>
            <button className="btn-primary flex-1 justify-center" disabled={!form.name || isPending} onClick={() => mutate(form)}>
              {isPending ? 'Création...' : 'Créer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function FolderCard({ folder, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="card hover:shadow-md transition-all duration-200">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{backgroundColor: folder.color + '20'}}>
          <Folder size={22} style={{color: folder.color}} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-800 truncate">{folder.name}</h3>
          {folder.description && <p className="text-xs text-gray-500 truncate">{folder.description}</p>}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Files size={12} />
          <span>{folder.documents?.length ?? 0}</span>
          {folder.children?.length > 0 && (
            <button onClick={() => setExpanded(!expanded)} className="p-1 hover:bg-gray-100 rounded-lg ml-1">
              <ChevronRight size={14} className={clsx('transition-transform', expanded && 'rotate-90')} />
            </button>
          )}
        </div>
        <button onClick={() => { if(confirm('Supprimer ce dossier ?')) onDelete(folder.id) }} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
          <Trash2 size={14} />
        </button>
      </div>
      {expanded && folder.children?.length > 0 && (
        <div className="mt-3 pl-4 space-y-2 border-l-2 border-gray-100">
          {folder.children.map(child => (
            <div key={child.id} className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-gray-50">
              <Folder size={16} style={{color: child.color}} />
              <span className="text-sm text-gray-700">{child.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function FoldersPage() {
  const [showNew, setShowNew] = useState(false)
  const { isEditor } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: folders, isLoading } = useQuery({
    queryKey: ['folders'], queryFn: () => foldersAPI.list().then(r => r.data)
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => foldersAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries(['folders']); toast.success('Dossier supprimé') },
    onError: (e) => toast.error(e.response?.data?.message || 'Erreur'),
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dossiers</h1>
          <p className="text-gray-500 text-sm mt-0.5">{folders?.length ?? 0} dossier(s) racine</p>
        </div>
        {isEditor() && <button className="btn-primary" onClick={() => setShowNew(true)}><Plus size={18} /> Nouveau dossier</button>}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-gray-100" />)}
        </div>
      ) : folders?.length === 0 ? (
        <div className="card text-center py-16">
          <FolderOpen size={48} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Aucun dossier créé</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {folders?.map(f => <FolderCard key={f.id} folder={f} onDelete={(id) => deleteMutation.mutate(id)} />)}
        </div>
      )}

      {showNew && <NewFolderModal onClose={() => setShowNew(false)} parentId={null} />}
    </div>
  )
}
