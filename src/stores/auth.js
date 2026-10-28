import { defineStore } from 'pinia'
import authService from '../services/authService'
import { tokenStorage } from '../services/api'

const USER_KEY = 'os.usuario'

function lerUsuario() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({ usuario: lerUsuario(), token: tokenStorage.get() }),
  getters: {
    autenticado: (s) => !!s.token,
    role: (s) => s.usuario?.role ?? null,
    primeiroNome: (s) => s.usuario?.nome?.split(' ')[0] ?? '',
  },
  actions: {
    async login(dados) {
      this.guardar(await authService.login(dados))
    },
    async registrar(dados) {
      await authService.registro(dados)
      // O cadastro não devolve token: entra em seguida com as mesmas credenciais.
      await this.login({ email: dados.email, senha: dados.senha })
    },
    guardar(resposta) {
      this.token = resposta.token
      this.usuario = resposta.usuario
      tokenStorage.set(resposta.token)
      localStorage.setItem(USER_KEY, JSON.stringify(resposta.usuario))
    },
    sair() {
      this.token = null
      this.usuario = null
      tokenStorage.clear()
      localStorage.removeItem(USER_KEY)
    },
  },
})
