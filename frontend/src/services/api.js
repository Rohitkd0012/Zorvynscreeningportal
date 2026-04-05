import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Attach JWT on every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email, password) =>
  api.post('/auth/login', { email, password }).then(r => r.data)

// ── Users ─────────────────────────────────────────────────────────────────────
export const getUsers    = (page = 0, size = 20) => api.get(`/users?page=${page}&size=${size}`).then(r => r.data)
export const createUser  = (data)    => api.post('/users', data).then(r => r.data)
export const updateUser  = (id, data) => api.patch(`/users/${id}`, data).then(r => r.data)
export const deleteUser  = (id)      => api.delete(`/users/${id}`)

// ── Records ───────────────────────────────────────────────────────────────────
export const getRecords = (params = {}) => api.get('/records', { params }).then(r => r.data)
export const getRecord  = (id)          => api.get(`/records/${id}`).then(r => r.data)
export const createRecord = (data)      => api.post('/records', data).then(r => r.data)
export const updateRecord = (id, data)  => api.patch(`/records/${id}`, data).then(r => r.data)
export const deleteRecord = (id)        => api.delete(`/records/${id}`)

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/dashboard/summary').then(r => r.data)
