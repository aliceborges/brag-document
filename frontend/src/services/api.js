import axios from 'axios'

// Criar instância do axios
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Interceptor para adicionar token de autenticação
api.interceptors.request.use(async (config) => {
  try {
    // Pegar token do Clerk usando o método correto
    const clerk = window.Clerk
    if (clerk?.session) {
      const token = await clerk.session.getToken()
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
  } catch (error) {
    console.warn('Não foi possível obter token de autenticação:', error)
  }
  
  return config
})

// Interceptor de resposta para tratamento de erros
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error || 'Erro na requisição'
    console.error('API Error:', message)
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  syncUser: (data) => api.post('/auth/sync', data),
  getMe: () => api.get('/auth/me'),
}

// Periods API
export const periodsApi = {
  list: () => api.get('/periods'),
  get: (id) => api.get(`/periods/${id}`),
  create: (data) => api.post('/periods', data),
  update: (id, data) => api.put(`/periods/${id}`, data),
  delete: (id) => api.delete(`/periods/${id}`),
  getTimeline: (id) => api.get(`/periods/${id}/timeline`),
}

// Entries API
export const entriesApi = {
  list: (params) => api.get('/entries', { params }),
  get: (id) => api.get(`/entries/${id}`),
  create: (data) => api.post('/entries', data),
  update: (id, data) => api.put(`/entries/${id}`, data),
  delete: (id) => api.delete(`/entries/${id}`),
  getToday: () => api.get('/entries/today'),
  search: (q) => api.get('/entries/search', { params: { q } }),
}

// AI API
export const aiApi = {
  processEntry: (entryId) => api.post(`/ai/process-entry/${entryId}`),
  processPending: () => api.post('/ai/process-pending'),
  reprocess: (entryId) => api.post(`/ai/reprocess/${entryId}`),
  getBatchStatus: () => api.get('/ai/batch-status'),
  preview: (content) => api.post('/ai/preview', { content }),
}

// Metrics API
export const metricsApi = {
  getDashboard: (periodId) => api.get('/metrics/dashboard', { params: { period_id: periodId } }),
  getPeriodMetrics: (periodId, params) => api.get(`/metrics/period/${periodId}`, { params }),
  getTimeline: (periodId, params) => api.get(`/metrics/period/${periodId}/timeline`, { params }),
  getByType: (periodId) => api.get(`/metrics/period/${periodId}/by-type`),
  getComparison: (periodId, params) => api.get(`/metrics/period/${periodId}/comparison`, { params }),
  getGlobal: () => api.get('/metrics/global'),
}

// Analysis API
export const analysisApi = {
  getPeriodAnalysis: (periodId, type) => api.get(`/analysis/period/${periodId}`, { params: { type } }),
  generateMonthly: (periodId, data) => api.post(`/analysis/period/${periodId}/monthly`, data),
  generateFinal: (periodId) => api.post(`/analysis/period/${periodId}/final`),
  getFinal: (periodId) => api.get(`/analysis/period/${periodId}/final`),
  getInsights: (periodId) => api.get(`/analysis/period/${periodId}/insights`),
  generateCustom: (periodId, data) => api.post(`/analysis/period/${periodId}/custom`, data),
  getCustomReports: (periodId) => api.get(`/analysis/period/${periodId}/custom-reports`),
}

// Projects API
export const projectsApi = {
  list: (params) => api.get('/projects', { params }),
  get: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  getActive: () => api.get('/projects/active'),
  getSummary: () => api.get('/projects/summary'),
}

export default api
