import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { documentsAPI, tagsAPI } from '../services/api'
import { Search, FileText, Filter } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import clsx from 'clsx'

const STATUS_STYLES = { draft: 'bg-orange-100 text-orange-700', published: 'bg-green-100 text-green-700', under_review: 'bg-blue-100 text-blue-700' }
const STATUS_LABELS = { draft: 'Brouillon', published: 'Publié', under_review: 'En révision' }

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [q, setQ] = useState(searchParams.get('q') || '')
  const [ext, setExt] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['search', q, ext],
    queryFn: () => documentsAPI.search({ q, extension: ext }).then(r => r.data),
    enabled: q.length >= 2,
  })

  useEffect(() => { if (searchParams.get('q')) setQ(searchParams.get('q')) }, [searchParams])

  const handleSearch = (e) => {
    e.preventDefault()
    if (q.trim().length >= 2) { setSearchParams({ q: q.trim() }); refetch() }
  }

  const docs = data?.data ?? []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Recherche avancée</h1>
        <p className="text-gray-500 text-sm mt-0.5">Recherchez dans tous vos documents</p>
      </div>

      <form onSubmit={handleSearch} className="card">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-10 text-base" value={q} onChange={e => setQ(e.target.value)} placeholder="Titre, description, contenu..." autoFocus />
          </div>
          <select className="input w-36 flex-shrink-0" value={ext} onChange={e => setExt(e.target.value)}>
            <option value="">Tous types</option>
            {['pdf','docx','xlsx','png','jpg'].map(e => <option key={e} value={e}>{e.toUpperCase()}</option>)}
          </select>
          <button type="submit" className="btn-primary flex-shrink-0"><Search size={16} /> Rechercher</button>
        </div>
      </form>

      {q.length >= 2 && (
        <div>
          {isLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="card h-20 animate-pulse bg-gray-100" />)}</div>
          ) : docs.length === 0 ? (
            <div className="card text-center py-12">
              <FileText size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500">Aucun résultat pour "<strong>{q}</strong>"</p>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-3">{data?.total} résultat(s) pour "<strong>{q}</strong>"</p>
              <div className="space-y-3">
                {docs.map(doc => (
                  <div key={doc.id} className="card cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all" onClick={() => navigate(`/documents/${doc.id}`)}>
                    <div className="flex items-start gap-4">
                      <span className="text-2xl flex-shrink-0">{doc.extension === 'pdf' ? '📄' : doc.extension?.includes('doc') ? '📝' : '📁'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-800 truncate">{doc.title}</h3>
                          <span className={clsx('badge flex-shrink-0', STATUS_STYLES[doc.status])}>{STATUS_LABELS[doc.status]}</span>
                        </div>
                        {doc.description && <p className="text-sm text-gray-500 line-clamp-2">{doc.description}</p>}
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                          <span>{doc.owner?.name}</span>
                          {doc.folder && <><span>·</span><span>{doc.folder.name}</span></>}
                          <span>·</span>
                          <span>{formatDistanceToNow(new Date(doc.updated_at), { addSuffix: true, locale: fr })}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
