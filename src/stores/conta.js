import { defineStore } from 'pinia'
import bancoService from '../services/bancoService'

export const useContaStore = defineStore('conta', {
  state: () => ({ contas: [], carregada: false, erro: null }),
  getters: {
    // Por ora o cliente usa a primeira conta; o design prevê trocar entre contas.
    atual: (s) => s.contas[0] ?? null,
  },
  actions: {
    async carregar() {
      this.erro = null
      try {
        this.contas = await bancoService.contas()
      } catch (e) {
        this.erro = e
      } finally {
        this.carregada = true
      }
    },
    // Cadastro com o banco fora do ar termina sem conta: o cliente pode abri-la depois.
    async abrir() {
      this.contas.push(await bancoService.abrirConta('CORRENTE'))
    },
    limpar() {
      this.contas = []
      this.carregada = false
      this.erro = null
    },
  },
})
