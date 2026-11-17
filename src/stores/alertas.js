import { defineStore } from 'pinia'
import motorService from '../services/motorService'

// Quantidade de alertas abertos, exibida no menu do painel. Atualizada ao navegar e depois de ações que a mudam
// (decidir um alerta, rodar uma análise).
export const useAlertasStore = defineStore('alertas', {
  state: () => ({ abertos: null }),
  actions: {
    async atualizar() {
      try {
        const r = await motorService.alertas({ status: 'ABERTO', size: 1 })
        this.abertos = r.totalElements
      } catch {
        // Mantém o último valor: o contador não deve quebrar o menu se o motor estiver acordando
      }
    },
  },
})
