const BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')

export const session = {
  get token() { return localStorage.getItem('fundament_token') || '' },
  set token(value) { value ? localStorage.setItem('fundament_token', value) : localStorage.removeItem('fundament_token') },
  get company() { return localStorage.getItem('fundament_company') || '' },
  set company(value) { value ? localStorage.setItem('fundament_company', value) : localStorage.removeItem('fundament_company') },
  clear() { this.token = ''; this.company = '' },
}

export async function api(path, options = {}) {
  const headers = { Accept: 'application/json', ...options.headers }
  const isLogin = path === '/auth/token/'
  if (session.token && !isLogin) headers.Authorization = `Token ${session.token}`
  if (session.company && !isLogin) headers['X-Company-ID'] = session.company
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${BASE}${path}`, { ...options, headers })
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(data?.detail || 'Не удалось выполнить запрос')
    error.status = response.status; error.data = data
    throw error
  }
  return data
}

export const list = async (resource, query = '') => {
  const data = await api(`/v1/${resource}/${query}`)
  return Array.isArray(data) ? data : data?.results || []
}

export async function login(username, password) {
  session.clear()
  const data = await api('/auth/token/', { method: 'POST', body: JSON.stringify({ username, password }) })
  session.token = data.token
  return data
}
