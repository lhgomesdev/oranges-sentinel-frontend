import axios from 'axios'

const TOKEN_KEY = 'os.token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Token expirado ou inválido: volta ao login (exceto na própria tela de login).
    if (err.response?.status === 401 && !err.config.url.includes('/api/auth/')) {
      tokenStorage.clear()
      window.location.assign('/login')
    }
    return Promise.reject(err)
  },
)

// Erros de domínio chegam como ProblemDetail (RFC 9457): usa `detail` quando houver.
export function mensagemDeErro(err, padrao = 'Não foi possível concluir a operação.') {
  return err.response?.data?.detail ?? err.response?.data?.title ?? padrao
}

export default api
