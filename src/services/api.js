import axios from 'axios'

const TOKEN_KEY = 'os.token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Os serviços gratuitos do Render hibernam e levam cerca de 3 minutos para acordar: sem prazo, a tela ficaria
// carregando para sempre. Passado o prazo, a requisição falha e a tela mostra uma mensagem.
const PRAZO_MS = 45000

// Uma instância por serviço de backend; todas enviam o mesmo JWT (emitido pelo auth).
function criarApi(baseURL) {
  const instancia = axios.create({
    baseURL,
    timeout: PRAZO_MS,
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

// URLs base dos serviços (também usadas para acordá-los, em stores/servicos.js)
export const URLS_SERVICOS = {
  auth: import.meta.env.VITE_AUTH_URL ?? 'http://localhost:8081',
  banco: import.meta.env.VITE_BANCO_URL ?? 'http://localhost:8080',
  motor: import.meta.env.VITE_MOTOR_URL ?? 'http://localhost:8082',
}

export const authApi = criarApi(URLS_SERVICOS.auth)
export const bancoApi = criarApi(URLS_SERVICOS.banco)
export const motorApi = criarApi(URLS_SERVICOS.motor)

// Erros de domínio chegam como ProblemDetail (RFC 9457): usa `detail` quando houver.
export function mensagemDeErro(err, padrao = 'Não foi possível concluir a operação.') {
  if (!err.response) {
    return 'O servidor demorou a responder. Ele pode estar iniciando (leva até 3 minutos): aguarde um pouco e tente de novo.'
  }
  return err.response?.data?.detail ?? err.response?.data?.title ?? padrao
}
