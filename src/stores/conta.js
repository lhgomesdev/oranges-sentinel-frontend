import { defineStore } from 'pinia'
import bancoService from '../services/bancoService'

export const useContaStore = defineStore('conta', {
  // `tique` muda a cada atualização bem-sucedida: as telas observam e recarregam o extrato junto com o saldo
  state: () => ({ contas: [], carregada: false, erro: null, tique: 0, sincronizando: false }),
  getters: {
    // Por ora o cliente usa a primeira conta; o design prevê trocar entre contas.
    atual: (s) => s.contas[0] ?? null,
  },
  actions: {
    async carregar() {
      this.erro = null
      try {
        this.contas = await bancoService.contas()
        this.tique++
      } catch (e) {
        this.erro = e
      } finally {
        this.carregada = true
      }
    },
    // Atualização em segundo plano (Pix recebido de outra pessoa, Pix retido liberado ou estornado). Silenciosa: sem
    // spinner e sem sobrepor uma consulta à outra; se falhar, a próxima tentativa resolve.
    async sincronizar() {
      if (this.sincronizando || !this.carregada) return
      this.sincronizando = true
      try {
        const contas = await bancoService.contas()
        this.contas = contas
        this.tique++
      } catch {
        // Mantém os dados atuais
      } finally {
        this.sincronizando = false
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
