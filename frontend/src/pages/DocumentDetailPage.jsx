import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { documentsAPI, workflowsAPI, activityAPI, usersAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { ArrowLeft, Upload, Download, GitBranch, History, Share2, Tag, Archive, Clock, User, ChevronDown } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { useDropzone } from 'react-dropzone'
import clsx from 'clsx'

const STATUS_STYLES = { draft: 'bg-orange-100 text-orange-700', published: 'bg-green-100 text-green-700', under_review: 'bg-blue-100 text-blue-700' }
const STATUS_LABELS = { draft: 'Brouillon', published: 'Publié', under_review: 'En révision' }

function UploadZone({ docId, onSuccess }) {
  const { mutate, isPending } = useMutation({
    mutationFn: ({ file, notes }) => {
      const fd = new FormData(); fd.append('file', file); fd.append('change_notes', notes)
      return documentsAPI.upload(docId, fd)
    },
    onSuccess: () => { toast.success('Fichier téléversé avec succès !'); onSuccess() },
    onError: () => toast.error('Erreur lors du téléversement'),
  })
  const [notes, setNotes] = useState('')
  const { getRootProps, getInputProps, acceptedFiles } = useDropzone({ multiple: false, maxSize: 52428800 })

  return (
    <div className="space-y-3">
      <div {...getRootProps()} className="border-2 border-dashed border-primary-300 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-all">
        <input {...getInputProps()} />
        <Upload size={32} className="text-primary-400 mx-auto mb-2" />
        {acceptedFiles[0] ? (
          <p className="text-primary-700 font-medium">{acceptedFiles[0].name}</p>
        ) : (
          <p className="text-gray-500 text-sm">Glissez un fichier ici, ou <span className="text-primary-700 font-medium">cliquez pour choisir</span></p>
        )}
        <p className="text-xs text-gray-400 mt-1">Max. 50 MB · PDF, DOCX, XLSX, PNG, JPG…</p>
      </div>
      {acceptedFiles[0] && (
        <>
          <input className="input text-sm" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes de modification (optionnel)..." />
          <button className="btn-primary w-full justify-center" disabled={isPending} onClick={() => mutate({ file: acceptedFiles[0], notes })}>
            {isPending ? 'Téléversement...' : 'Confirmer le téléversement'}
          </button>
        </>
      )}
    </div>
  )
}

function WorkflowModal({ docId, onClose }) {
  const [form, setForm] = useState({ assigned_to: '', type: 'validation', comments: '', due_date: '' })
  const { data: users } = useQuery({ queryKey: ['users'], queryFn: () => usersAPI.list().then(r => r.data.data) })
  const { mutate, isPending } = useMutation({
    mutationFn: (data) => workflowsAPI.create({ ...data, document_id: docId }),
    onSuccess: () => { toast.success('Workflow créé !'); onClose() },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-5">Créer un workflow</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Assigner à</label>
            <select className="input" value={form.assigned_to} onChange={e => setForm(f => ({...f, assigned_to: e.target.value}))}>
              <option value="">Choisir un utilisateur</option>
              {users?.map(u => <option key={u.id} value={u.id}>{u.name} ({u.roles?.[0]?.name})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))}>
              <option value="validation">Validation</option>
              <option value="approval">Approbation</option>
              <option value="review">Révision</option>
            </select>
          </div>
          <div>
            <label className="label">Commentaires</label>
            <textarea className="input resize-none h-20" value={form.comments} onChange={e => setForm(f => ({...f, comments: e.target.value}))} />
          </div>
          <div>
            <label className="label">Date limite</label>
            <input type="date" className="input" value={form.due_date} onChange={e => setForm(f => ({...f, due_date: e.target.value}))} />
          </div>
          <div className="flex gap-3">
            <button className="btn-secondary flex-1 justify-center" onClick={onClose}>Annuler</button>
            <button className="btn-primary flex-1 justify-center" disabled={!form.assigned_to || isPending} onClick={() => mutate(form)}>
              {isPending ? 'Création...' : 'Créer le workflow'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DocumentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isEditor } = useAuthStore()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('details')
  const [showWorkflow, setShowWorkflow] = useState(false)

  const { data: doc, isLoading } = useQuery({
    queryKey: ['document', id],
    queryFn: () => documentsAPI.get(id).then(r => r.data),
  })

  const { data: activities } = useQuery({
    queryKey: ['document-activity', id],
    queryFn: () => activityAPI.forDocument(id).then(r => r.data),
    enabled: activeTab === 'activity',
  })

  const archiveMutation = useMutation({
    mutationFn: () => doc.is_archived ? documentsAPI.restore(id) : documentsAPI.archive(id),
    onSuccess: () => { queryClient.invalidateQueries(['document', id]); toast.success(doc.is_archived ? 'Restauré !' : 'Archivé !') },
  })

  const handleDownload = async () => {
    try {
      const res = await documentsAPI.download(id)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a'); a.href = url; a.download = doc.file_name || doc.title; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Erreur téléchargement') }
  }

  if (isLoading) return <div className="animate-pulse space-y-4"><div className="h-8 bg-gray-100 rounded-xl w-64" /><div className="card h-64 bg-gray-100" /></div>
  if (!doc) return <div className="card text-center py-16 text-gray-500">Document introuvable</div>

  const tabs = [
    { id: 'details', label: 'Détails' },
    { id: 'versions', label: `Versions (${doc.versions?.length ?? 0})` },
    { id: 'workflows', label: `Workflows (${doc.workflows?.length ?? 0})` },
    { id: 'activity', label: 'Activité' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-800 truncate">{doc.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className={clsx('badge', STATUS_STYLES[doc.status])}>{STATUS_LABELS[doc.status]}</span>
            <span className="text-xs text-gray-400">Version {doc.version}</span>
            {doc.is_archived && <span className="badge bg-gray-100 text-gray-600">Archivé</span>}
          </div>
        </div>
        {isEditor() && (
          <div className="flex gap-2">
            {doc.file_path && <button className="btn-secondary text-sm" onClick={handleDownload}><Download size={16} /> Télécharger</button>}
            <button className="btn-secondary text-sm" onClick={() => setShowWorkflow(true)}><GitBranch size={16} /> Workflow</button>
            <button className="btn-secondary text-sm" onClick={() => archiveMutation.mutate()}>
              <Archive size={16} /> {doc.is_archived ? 'Restaurer' : 'Archiver'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="xl:col-span-2 space-y-4">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 gap-1">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={clsx('px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors', activeTab === tab.id ? 'text-primary-800 border-b-2 border-primary-800 -mb-px' : 'text-gray-500 hover:text-gray-700')}>
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'details' && (
            <div className="card space-y-4">
              {doc.description && <p className="text-gray-600 text-sm">{doc.description}</p>}
              {isEditor() && (
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-3 flex items-center gap-2"><Upload size={16} /> Téléverser un fichier</h3>
                  <UploadZone docId={id} onSuccess={() => queryClient.invalidateQueries(['document', id])} />
                </div>
              )}
              {doc.tags?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm text-gray-700 mb-2 flex items-center gap-2"><Tag size={16} /> Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {doc.tags.map(tag => <span key={tag.id} className="badge text-white" style={{backgroundColor: tag.color}}>{tag.name}</span>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'versions' && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><History size={16} /> Historique des versions</h3>
              {doc.versions?.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">Aucune version archivée</p>
              ) : (
                <div className="space-y-3">
                  {doc.versions?.map(v => (
                    <div key={v.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                      <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center text-primary-700 font-mono text-sm font-bold">{v.version_number}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-700">{v.change_notes || 'Mise à jour'}</p>
                        <p className="text-xs text-gray-400">par {v.changed_by?.name} · {format(new Date(v.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'workflows' && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><GitBranch size={16} /> Workflows</h3>
              {doc.workflows?.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">Aucun workflow</p>
              ) : (
                <div className="space-y-3">
                  {doc.workflows?.map(w => (
                    <div key={w.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                      <span className={clsx('badge', w.status === 'approved' ? 'bg-green-100 text-green-700' : w.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700')}>
                        {w.status === 'approved' ? 'Approuvé' : w.status === 'rejected' ? 'Rejeté' : 'En attente'}
                      </span>
                      <div className="flex-1"><p className="text-sm text-gray-700 capitalize">{w.type}</p>{w.comments && <p className="text-xs text-gray-400 truncate">{w.comments}</p>}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><Clock size={16} /> Journal d'activité</h3>
              <div className="space-y-3">
                {activities?.map((act, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{act.causer?.name?.charAt(0)}</div>
                    <div><p className="text-sm text-gray-700">{act.description}</p><p className="text-xs text-gray-400">{act.causer?.name} · {format(new Date(act.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}</p></div>
                  </div>
                ))}
                {!activities?.length && <p className="text-gray-400 text-sm text-center py-8">Aucune activité</p>}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-sm text-gray-700 mb-4">Informations</h3>
            <dl className="space-y-3 text-sm">
              {[
                ['Propriétaire', doc.owner?.name],
                ['Dossier', doc.folder?.name || '—'],
                ['Extension', doc.extension?.toUpperCase() || '—'],
                ['Taille', doc.file_size_human || '—'],
                ['Version', doc.version],
                ['Créé le', doc.created_at ? format(new Date(doc.created_at), 'dd MMM yyyy', { locale: fr }) : '—'],
                ['Modifié le', doc.updated_at ? format(new Date(doc.updated_at), 'dd MMM yyyy', { locale: fr }) : '—'],
              ].map(([key, val]) => (
                <div key={key} className="flex justify-between gap-2">
                  <dt className="text-gray-500">{key}</dt>
                  <dd className="font-medium text-gray-700 truncate text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </div>

          {doc.metadata && Object.keys(doc.metadata).length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-sm text-gray-700 mb-4">Métadonnées</h3>
              <dl className="space-y-2 text-sm">
                {Object.entries(doc.metadata).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-gray-500 capitalize">{k}</dt>
                    <dd className="font-medium text-gray-700">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {showWorkflow && <WorkflowModal docId={id} onClose={() => setShowWorkflow(false)} />}
    </div>
  )
}
