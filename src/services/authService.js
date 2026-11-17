import { authApi } from './api'

export default {
  login: (dados) => authApi.post('/api/auth/login', dados).then((r) => r.data),
  registro: (dados) => authApi.post('/api/auth/registro', dados).then((r) => r.data),
  eu: () => authApi.get('/api/usuarios/me').then((r) => r.data),
  // Gestão de usuários (somente ADMIN)
  usuarios: (params) => authApi.get('/api/admin/usuarios', { params }).then((r) => r.data),
  criarUsuario: (dados) => authApi.post('/api/admin/usuarios', dados).then((r) => r.data),
  alterarUsuario: (id, dados) => authApi.patch(`/api/admin/usuarios/${id}`, dados).then((r) => r.data),
}
