import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ged_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    if (status === 401) {
      localStorage.removeItem('ged_token')
      localStorage.removeItem('ged_user')
      window.location.href = '/login'
    } else if (status === 403) {
      toast.error('Accès non autorisé')
    } else if (status === 422) {
      const errors = err.response.data.errors
      if (errors) {
        Object.values(errors).flat().forEach(msg => toast.error(msg))
      }
    } else if (status >= 500) {
      toast.error('Erreur serveur. Veuillez réessayer.')
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
}

// Documents
export const documentsAPI = {
  list: (params) => api.get('/documents', { params }),
  create: (data) => api.post('/documents', data),
  get: (id) => api.get(`/documents/${id}`),
  update: (id, data) => api.put(`/documents/${id}`, data),
  delete: (id) => api.delete(`/documents/${id}`),
  upload: (id, formData) => api.post(`/documents/${id}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
  preview: (id) => `/api/documents/${id}/preview`,
  versions: (id) => api.get(`/documents/${id}/versions`),
  share: (id, data) => api.post(`/documents/${id}/share`, data),
  attachTags: (id, data) => api.post(`/documents/${id}/tags`, data),
  search: (params) => api.get('/documents/search', { params }),
  archive: (id) => api.put(`/documents/${id}/archive`),
  restore: (id) => api.put(`/documents/${id}/restore`),
}

// Folders
export const foldersAPI = {
  list: () => api.get('/folders'),
  create: (data) => api.post('/folders', data),
  get: (id) => api.get(`/folders/${id}`),
  update: (id, data) => api.put(`/folders/${id}`, data),
  delete: (id) => api.delete(`/folders/${id}`),
}

// Workflows
export const workflowsAPI = {
  list: (params) => api.get('/workflows', { params }),
  pending: () => api.get('/workflows/pending'),
  create: (data) => api.post('/workflows', data),
  approve: (id, data) => api.post(`/workflows/${id}/approve`, data),
  reject: (id, data) => api.post(`/workflows/${id}/reject`, data),
}

// Tags
export const tagsAPI = {
  list: () => api.get('/tags'),
  create: (data) => api.post('/tags', data),
  delete: (id) => api.delete(`/tags/${id}`),
}

// Dashboard
export const dashboardAPI = {
  stats: () => api.get('/dashboard/stats'),
  recent: () => api.get('/dashboard/recent'),
}

// Users
export const usersAPI = {
  list: () => api.get('/users'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  assignRole: (id, role) => api.put(`/users/${id}/role`, { role }),
  toggleActive: (id) => api.put(`/users/${id}/toggle-active`),
}

// Activity
export const activityAPI = {
  list: (params) => api.get('/activities', { params }),
  forDocument: (id) => api.get(`/activities/document/${id}`),
}
