import axios from 'axios'

const TOKEN_KEY = 'os.token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Uma instância por serviço de backend; todas enviam o mesmo JWT (emitido pelo auth).
function criarApi(baseURL) {
  const instancia = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
  })

  instancia.interceptors.request.use((config) => {
    const token = tokenStorage.get()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  instancia.interceptors.response.use(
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

  return instancia
}

export const authApi = criarApi(import.meta.env.VITE_AUTH_URL ?? 'http://localhost:8081')
export const bancoApi = criarApi(import.meta.env.VITE_BANCO_URL ?? 'http://localhost:8080')
export const motorApi = criarApi(import.meta.env.VITE_MOTOR_URL ?? 'http://localhost:8082')

// Erros de domínio chegam como ProblemDetail (RFC 9457): usa `detail` quando houver.
export function mensagemDeErro(err, padrao = 'Não foi possível concluir a operação.') {
  return err.response?.data?.detail ?? err.response?.data?.title ?? padrao
}
