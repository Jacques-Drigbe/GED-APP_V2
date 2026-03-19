import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { workflowsAPI } from '../services/api'
import { useState } from 'react'
import { GitBranch, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useAuthStore } from '../store/authStore'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const STATUS_CONFIG = {
  pending:  { label: 'En attente', color: 'bg-orange-100 text-orange-700', icon: Clock },
  approved: { label: 'Approuvé',   color: 'bg-green-100 text-green-700',  icon: CheckCircle },
  rejected: { label: 'Rejeté',     color: 'bg-red-100 text-red-700',     icon: XCircle },
}

const TYPE_LABELS = { validation: 'Validation', approval: 'Approbation', review: 'Révision' }

function ActionModal({ workflow, action, onClose }) {
  const [comments, setComments] = useState('')
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: () => action === 'approve'
      ? workflowsAPI.approve(workflow.id, { comments })
      : workflowsAPI.reject(workflow.id, { comments }),
    onSuccess: () => {
      queryClient.invalidateQueries(['workflows'])
      toast.success(action === 'approve' ? 'Workflow approuvé !' : 'Workflow rejeté')
      onClose()
    },
  })
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-2">{action === 'approve' ? '✅ Approuver' : '❌ Rejeter'}</h2>
        <p className="text-sm text-gray-500 mb-4">Document : <span className="font-medium text-gray-700">{workflow.document?.title}</span></p>
        <div className="mb-4">
          <label className="label">Commentaires {action === 'reject' && <span className="text-red-500">*</span>}</label>
          <textarea className="input resize-none h-24" value={comments} onChange={e => setComments(e.target.value)} placeholder="Ajouter un commentaire..." />
        </div>
        <div className="flex gap-3">
          <button className="btn-secondary flex-1 justify-center" onClick={onClose}>Annuler</button>
          <button
            className={clsx('flex-1 justify-center', action === 'approve' ? 'btn-primary' : 'btn-danger')}
            disabled={isPending || (action === 'reject' && !comments)}
            onClick={() => mutate()}
          >
            {isPending ? 'En cours...' : action === 'approve' ? 'Approuver' : 'Rejeter'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function WorkflowsPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [actionModal, setActionModal] = useState(null) // { workflow, action }

  const { data, isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: () => workflowsAPI.list().then(r => r.data),
  })

  const workflows = data?.data ?? []
  const pending = workflows.filter(w => w.status === 'pending' && w.assigned_to === user?.id)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Workflows</h1>
        <p className="text-gray-500 text-sm mt-0.5">{pending.length} workflow(s) en attente de votre action</p>
      </div>

      {pending.length > 0 && (
        <div className="card border-l-4 border-orange-400 bg-orange-50/50">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={18} className="text-orange-600" />
            <h2 className="font-semibold text-orange-800">Action requise</h2>
          </div>
          <div className="space-y-3">
            {pending.map(w => (
              <div key={w.id} className="bg-white rounded-xl p-4 flex items-center gap-4 shadow-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 truncate">{w.document?.title}</p>
                  <p className="text-sm text-gray-500">Demandé par {w.requested_by?.name} · {TYPE_LABELS[w.type]}</p>
                  {w.due_date && <p className="text-xs text-red-500 mt-0.5">Échéance : {format(new Date(w.due_date), 'dd MMM yyyy', { locale: fr })}</p>}
                </div>
                <div className="flex gap-2">
                  <button className="btn-primary text-sm py-1.5" onClick={() => setActionModal({ workflow: w, action: 'approve' })}><CheckCircle size={14} /> Approuver</button>
                  <button className="btn-danger text-sm py-1.5" onClick={() => setActionModal({ workflow: w, action: 'reject' })}><XCircle size={14} /> Rejeter</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4">Tous les workflows</h2>
        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-xl" />)}</div>
        ) : workflows.length === 0 ? (
          <div className="text-center py-12">
            <GitBranch size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">Aucun workflow</p>
          </div>
        ) : (
          <div className="space-y-3">
            {workflows.map(w => {
              const config = STATUS_CONFIG[w.status]
              const Icon = config.icon
              return (
                <div key={w.id} className="flex items-center gap-4 p-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer transition-colors" onClick={() => navigate(`/documents/${w.document_id}`)}>
                  <Icon size={18} className={clsx('flex-shrink-0', w.status === 'approved' ? 'text-green-600' : w.status === 'rejected' ? 'text-red-600' : 'text-orange-500')} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{w.document?.title}</p>
                    <p className="text-xs text-gray-500">{TYPE_LABELS[w.type]} · Assigné à {w.assigned_to?.name}</p>
                  </div>
                  <div className="text-right">
                    <span className={clsx('badge', config.color)}>{config.label}</span>
                    <p className="text-xs text-gray-400 mt-1">{format(new Date(w.created_at), 'dd MMM yyyy', { locale: fr })}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {actionModal && <ActionModal workflow={actionModal.workflow} action={actionModal.action} onClose={() => setActionModal(null)} />}
    </div>
  )
}
