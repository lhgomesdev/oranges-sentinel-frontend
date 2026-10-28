import { authApi } from './api'

export default {
  login: (dados) => authApi.post('/api/auth/login', dados).then((r) => r.data),
  registro: (dados) => authApi.post('/api/auth/registro', dados).then((r) => r.data),
  eu: () => authApi.get('/api/usuarios/me').then((r) => r.data),
}
