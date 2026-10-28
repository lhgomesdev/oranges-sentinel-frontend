import api from './api'

export default {
  login: (dados) => api.post('/api/auth/login', dados).then((r) => r.data),
  registro: (dados) => api.post('/api/auth/registro', dados).then((r) => r.data),
  eu: () => api.get('/api/usuarios/me').then((r) => r.data),
}
