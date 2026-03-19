// src/services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// Intercepteur requête – injecter le token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ged_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Intercepteur réponse – gérer les erreurs globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ged_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────────────
export const authService = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (data: FormData) =>
    api.put('/auth/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data: { current_password: string; password: string; password_confirmation: string }) =>
    api.put('/auth/password', data),
};

// ── Dashboard ─────────────────────────────────────────────────────────────
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getRecentActivity: () => api.get('/dashboard/recent-activity'),
  getStorageUsage: () => api.get('/dashboard/storage-usage'),
};

// ── Documents ─────────────────────────────────────────────────────────────
export const documentService = {
  list: (params?: Record<string, unknown>) => api.get('/documents', { params }),
  get: (id: number) => api.get(`/documents/${id}`),
  create: (data: Record<string, unknown>) => api.post('/documents', data),
  update: (id: number, data: Record<string, unknown>) => api.put(`/documents/${id}`, data),
  delete: (id: number) => api.delete(`/documents/${id}`),
  upload: (id: number, file: File, changeSummary?: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (changeSummary) fd.append('change_summary', changeSummary);
    return api.post(`/documents/${id}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  download: (id: number) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
  preview: (id: number) => `${api.defaults.baseURL}/documents/${id}/preview`,
  move: (id: number, folderId: number | null) => api.post(`/documents/${id}/move`, { folder_id: folderId }),
  copy: (id: number, folderId?: number) => api.post(`/documents/${id}/copy`, { folder_id: folderId }),
  lock: (id: number) => api.post(`/documents/${id}/lock`),
  unlock: (id: number) => api.post(`/documents/${id}/unlock`),
  archive: (id: number) => api.post(`/documents/${id}/archive`),
  restore: (id: number) => api.post(`/documents/${id}/restore`),
  share: (id: number, data: { user_ids: number[]; permission: string; expires_at?: string }) =>
    api.post(`/documents/${id}/share`, data),
  getVersions: (id: number) => api.get(`/documents/${id}/versions`),
  restoreVersion: (docId: number, versionId: number) =>
    api.post(`/documents/${docId}/versions/${versionId}/restore`),
  getComments: (id: number) => api.get(`/documents/${id}/comments`),
  addComment: (id: number, content: string, parentId?: number) =>
    api.post(`/documents/${id}/comments`, { content, parent_id: parentId }),
  deleteComment: (docId: number, commentId: number) =>
    api.delete(`/documents/${docId}/comments/${commentId}`),
  attachTags: (id: number, tagIds: number[]) => api.post(`/documents/${id}/tags`, { tag_ids: tagIds }),
  detachTag: (docId: number, tagId: number) => api.delete(`/documents/${docId}/tags/${tagId}`),
};

// ── Folders ───────────────────────────────────────────────────────────────
export const folderService = {
  list: (params?: Record<string, unknown>) => api.get('/folders', { params }),
  tree: () => api.get('/folders/tree'),
  get: (id: number) => api.get(`/folders/${id}`),
  create: (data: Record<string, unknown>) => api.post('/folders', data),
  update: (id: number, data: Record<string, unknown>) => api.put(`/folders/${id}`, data),
  delete: (id: number) => api.delete(`/folders/${id}`),
  breadcrumb: (id: number) => api.get(`/folders/${id}/breadcrumb`),
  move: (id: number, parentId: number | null) => api.post(`/folders/${id}/move`, { parent_id: parentId }),
  share: (id: number, data: { user_ids: number[]; permission: string }) =>
    api.post(`/folders/${id}/share`, data),
};

// ── Workflows ─────────────────────────────────────────────────────────────
export const workflowService = {
  list: (params?: Record<string, unknown>) => api.get('/workflows', { params }),
  get: (id: number) => api.get(`/workflows/${id}`),
  create: (data: Record<string, unknown>) => api.post('/workflows', data),
  approve: (id: number, comment?: string) => api.post(`/workflows/${id}/approve`, { comment }),
  reject: (id: number, comment: string) => api.post(`/workflows/${id}/reject`, { comment }),
  cancel: (id: number) => api.post(`/workflows/${id}/cancel`),
  myWorkflows: () => api.get('/my-workflows'),
  pendingApprovals: () => api.get('/pending-approvals'),
};

// ── Users ─────────────────────────────────────────────────────────────────
export const userService = {
  list: (params?: Record<string, unknown>) => api.get('/users', { params }),
  get: (id: number) => api.get(`/users/${id}`),
  create: (data: Record<string, unknown>) => api.post('/users', data),
  update: (id: number, data: Record<string, unknown>) => api.put(`/users/${id}`, data),
  delete: (id: number) => api.delete(`/users/${id}`),
  activate: (id: number) => api.post(`/users/${id}/activate`),
  deactivate: (id: number) => api.post(`/users/${id}/deactivate`),
  assignRole: (id: number, role: string) => api.post(`/users/${id}/roles`, { role }),
};

// ── Tags ──────────────────────────────────────────────────────────────────
export const tagService = {
  list: (search?: string) => api.get('/tags', { params: { search } }),
  create: (data: { name: string; color?: string }) => api.post('/tags', data),
  delete: (id: number) => api.delete(`/tags/${id}`),
};

// ── Search ────────────────────────────────────────────────────────────────
export const searchService = {
  search: (q: string) => api.get('/search', { params: { q } }),
};

// ── Audit ─────────────────────────────────────────────────────────────────
export const auditService = {
  list: (params?: Record<string, unknown>) => api.get('/audit-logs', { params }),
  export: () => api.get('/audit-logs/export', { responseType: 'blob' }),
};
