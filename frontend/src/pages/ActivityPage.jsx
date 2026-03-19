import { useQuery } from '@tanstack/react-query'
import { activityAPI } from '../services/api'
import { Activity, User } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

export default function ActivityPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['activities'],
    queryFn: () => activityAPI.list().then(r => r.data),
  })

  const activities = data?.data ?? []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Journal d'audit</h1>
        <p className="text-gray-500 text-sm mt-0.5">Traçabilité complète de toutes les actions</p>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="space-y-4">{[...Array(8)].map((_, i) => <div key={i} className="h-14 bg-gray-100 animate-pulse rounded-xl" />)}</div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12">
            <Activity size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">Aucune activité enregistrée</p>
          </div>
        ) : (
          <div className="relative">
            <div className="absolute left-5 top-0 bottom-0 w-px bg-gray-100" />
            <div className="space-y-0">
              {activities.map((act, i) => (
                <div key={i} className="flex items-start gap-4 py-4 pl-2 group">
                  <div className="relative z-10 w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-sm font-bold flex-shrink-0">
                    {act.causer?.name?.charAt(0) ?? <User size={14} />}
                  </div>
                  <div className="flex-1 min-w-0 pt-1">
                    <p className="text-sm text-gray-800">
                      <span className="font-medium">{act.causer?.name ?? 'Système'}</span>{' '}
                      <span className="text-gray-600">{act.description}</span>
                    </p>
                    {act.subject && <p className="text-xs text-gray-400 mt-0.5">{act.subject_type?.split('\\').pop()} #{act.subject_id}</p>}
                    <p className="text-xs text-gray-400 mt-0.5">{format(new Date(act.created_at), "dd MMM yyyy 'à' HH:mm", { locale: fr })}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
