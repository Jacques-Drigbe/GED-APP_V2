import { useQuery } from '@tanstack/react-query'
import { dashboardAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { Files, FolderOpen, GitBranch, Archive, HardDrive, TrendingUp, Clock } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

const STATUS_COLORS = { draft: '#FB8C00', published: '#43A047', under_review: '#1E88E5' }
const STATUS_LABELS = { draft: 'Brouillon', published: 'Publié', under_review: 'En révision' }

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-800">{value ?? '—'}</p>
        <p className="text-sm text-gray-500">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(1) + ' GB'
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB'
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB'
  return bytes + ' B'
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { data: stats, isLoading: loadingStats } = useQuery({ queryKey: ['dashboard-stats'], queryFn: () => dashboardAPI.stats().then(r => r.data) })
  const { data: activities } = useQuery({ queryKey: ['dashboard-recent'], queryFn: () => dashboardAPI.recent().then(r => r.data) })

  const statusData = stats?.by_status
    ? Object.entries(stats.by_status).map(([status, count]) => ({ name: STATUS_LABELS[status] || status, value: count, color: STATUS_COLORS[status] || '#ccc' }))
    : []

  const extensionData = stats?.by_extension
    ? Object.entries(stats.by_extension).map(([ext, count]) => ({ name: ext?.toUpperCase() || '?', count }))
    : []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Bonjour, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 mt-1">Voici un aperçu de votre espace GED</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Files} label="Documents" value={stats?.total_documents} color="bg-primary-700" sub={`${stats?.recent_uploads ?? 0} ce mois`} />
        <StatCard icon={FolderOpen} label="Dossiers" value={stats?.total_folders} color="bg-blue-600" />
        <StatCard icon={GitBranch} label="Workflows en attente" value={stats?.pending_workflows} color="bg-orange-500" />
        <StatCard icon={HardDrive} label="Stockage utilisé" value={formatBytes(stats?.storage_used)} color="bg-purple-600" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Status chart */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-primary-700" /> Statuts des documents</h2>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" outerRadius={75} dataKey="value" label={({name, value}) => `${name}: ${value}`} labelLine={false}>
                  {statusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="h-48 flex items-center justify-center text-gray-400 text-sm">Aucun document</div>}
        </div>

        {/* Extensions chart */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><Files size={18} className="text-primary-700" /> Types de fichiers</h2>
          {extensionData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={extensionData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2E7D32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-48 flex items-center justify-center text-gray-400 text-sm">Aucun fichier uploadé</div>}
        </div>

        {/* Recent activity */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2"><Clock size={18} className="text-primary-700" /> Activité récente</h2>
          <div className="space-y-3 max-h-52 overflow-y-auto">
            {activities?.length > 0 ? activities.slice(0, 8).map((act, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-bold flex-shrink-0 mt-0.5">
                  {act.causer?.name?.charAt(0) ?? '?'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-gray-700 truncate">{act.description}</p>
                  <p className="text-xs text-gray-400">{act.causer?.name} · {formatDistanceToNow(new Date(act.created_at), { addSuffix: true, locale: fr })}</p>
                </div>
              </div>
            )) : <p className="text-sm text-gray-400 text-center py-8">Aucune activité récente</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
