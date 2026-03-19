import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { documentsAPI, foldersAPI, tagsAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { useNavigate } from 'react-router-dom'
import { Plus, Upload, FileText, File, Image, Archive, MoreVertical, Download, Eye, Trash2, FolderOpen, Tag } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { useDropzone } from 'react-dropzone'
import clsx from 'clsx'

const EXT_ICONS = { pdf: '📄', docx: '📝', doc: '📝', xlsx: '📊', xls: '📊', png: '🖼️', jpg: '🖼️', jpeg: '🖼️' }
const STATUS_STYLES = {
  draft: 'bg-orange-100 text-orange-700',
  published: 'bg-green-100 text-green-700',
  under_review: 'bg-blue-100 text-blue-700',
}
const STATUS_LABELS = { draft: 'Brouillon', published: 'Publié', under_review: 'En révision' }

function NewDocModal({ onClose, folders }) {
  const [form, setForm] = useState({ title: '', description: '', folder_id: '', status: 'draft' })
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: (data) => documentsAPI.create(data),
    onSuccess: () => { queryClient.invalidateQueries(['documents']); toast.success('Document créé !'); onClose() },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-5">Nouveau document</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Titre *</label>
            <input className="input" value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} placeholder="Nom du document" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none h-20" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} placeholder="Description optionnelle..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Dossier</label>
              <select className="input" value={form.folder_id} onChange={e => setForm(f => ({...f, folder_id: e.target.value}))}>
                <option value="">Aucun dossier</option>
                {folders?.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Statut</label>
              <select className="input" value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn-secondary flex-1 justify-center" onClick={onClose}>Annuler</button>
            <button className="btn-primary flex-1 justify-center" disabled={!form.title || isPending} onClick={() => mutate(form)}>
              {isPending ? 'Création...' : 'Créer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DocCard({ doc, onDelete }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const ext = doc.extension?.toLowerCase()
  const icon = EXT_ICONS[ext] || '📁'

  const handleDownload = async (e) => {
    e.stopPropagation()
    try {
      const res = await documentsAPI.download(doc.id)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a'); a.href = url; a.download = doc.file_name || doc.title; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Erreur lors du téléchargement') }
  }

  return (
    <div className="card cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group relative" onClick={() => navigate(`/documents/${doc.id}`)}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-3xl">{icon}</span>
        <div className="flex items-center gap-2">
          <span className={clsx('badge', STATUS_STYLES[doc.status])}>{STATUS_LABELS[doc.status]}</span>
          <div className="relative">
            <button className="p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-gray-100 transition-all" onClick={e => { e.stopPropagation(); setMenu(!menu) }}>
              <MoreVertical size={16} className="text-gray-500" />
            </button>
            {menu && (
              <div className="absolute right-0 top-8 bg-white rounded-xl shadow-xl border border-gray-100 py-1 w-44 z-10" onClick={e => e.stopPropagation()}>
                <button className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => navigate(`/documents/${doc.id}`)}>
                  <Eye size={14} /> Voir le détail
                </button>
                {doc.file_path && <button className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={handleDownload}>
                  <Download size={14} /> Télécharger
                </button>}
                <button className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50" onClick={(e) => { e.stopPropagation(); onDelete(doc.id); setMenu(false) }}>
                  <Trash2 size={14} /> Supprimer
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <h3 className="font-semibold text-gray-800 truncate mb-1">{doc.title}</h3>
      {doc.description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{doc.description}</p>}
      <div className="flex items-center gap-2 flex-wrap">
        {doc.tags?.map(tag => (
          <span key={tag.id} className="badge text-white text-xs" style={{backgroundColor: tag.color}}>{tag.name}</span>
        ))}
      </div>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
        <div className="flex items-center gap-1 text-gray-400 text-xs">
          {doc.folder && <><FolderOpen size={12} /><span className="truncate max-w-24">{doc.folder.name}</span></>}
        </div>
        <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(doc.updated_at), { addSuffix: true, locale: fr })}</span>
      </div>
    </div>
  )
}

export default function DocumentsPage() {
  const [showNew, setShowNew] = useState(false)
  const [filter, setFilter] = useState({ status: '', folder_id: '' })
  const queryClient = useQueryClient()
  const { isEditor } = useAuthStore()

  const { data, isLoading } = useQuery({
    queryKey: ['documents', filter],
    queryFn: () => documentsAPI.list(filter).then(r => r.data),
  })

  const { data: folders } = useQuery({ queryKey: ['folders'], queryFn: () => foldersAPI.list().then(r => r.data) })

  const deleteMutation = useMutation({
    mutationFn: (id) => documentsAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries(['documents']); toast.success('Document supprimé') },
  })

  const docs = data?.data ?? []

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Documents</h1>
          <p className="text-gray-500 text-sm mt-0.5">{data?.total ?? 0} document(s) au total</p>
        </div>
        {isEditor() && (
          <button className="btn-primary" onClick={() => setShowNew(true)}>
            <Plus size={18} /> Nouveau document
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select className="input w-auto text-sm" value={filter.status} onChange={e => setFilter(f => ({...f, status: e.target.value}))}>
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="published">Publié</option>
          <option value="under_review">En révision</option>
        </select>
        <select className="input w-auto text-sm" value={filter.folder_id} onChange={e => setFilter(f => ({...f, folder_id: e.target.value}))}>
          <option value="">Tous les dossiers</option>
          {folders?.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>

      {/* Documents grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="card h-44 animate-pulse bg-gray-100" />)}
        </div>
      ) : docs.length === 0 ? (
        <div className="card text-center py-16">
          <FileText size={48} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Aucun document trouvé</p>
          {isEditor() && <button className="btn-primary mt-4 mx-auto" onClick={() => setShowNew(true)}><Plus size={16} /> Créer un document</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {docs.map(doc => <DocCard key={doc.id} doc={doc} onDelete={(id) => { if(confirm('Supprimer ce document ?')) deleteMutation.mutate(id) }} />)}
        </div>
      )}

      {showNew && <NewDocModal onClose={() => setShowNew(false)} folders={folders} />}
    </div>
  )
}
