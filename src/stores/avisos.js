import { defineStore } from 'pinia'

const DURACAO_MS = { sucesso: 5000, info: 5000, aviso: 7000, erro: 8000 }
let proximoId = 1

/**
 * Toasts globais e anúncios para leitores de tela. Os toasts também são lidos (role status/alert); `anunciar`
 * fala sem mostrar nada na tela (troca de página, atualizações em segundo plano).
 */
export const useAvisosStore = defineStore('avisos', {
  state: () => ({ toasts: [], anuncio: '', anuncioUrgente: '' }),
  actions: {
    mostrar(texto, tipo = 'info', { duracao } = {}) {
      const toast = { id: proximoId++, texto, tipo, duracao: duracao ?? DURACAO_MS[tipo] ?? 5000 }
      this.toasts.push(toast)
      // Mais de 4 ao mesmo tempo vira ruído: some o mais antigo
      if (this.toasts.length > 4) this.toasts.shift()
      // A leitura vai pelas regiões fixas do App: região criada junto com o texto nem sempre é anunciada
      this.anunciar(texto, tipo === 'erro')
      return toast.id
    },
    sucesso(texto, opcoes) {
      return this.mostrar(texto, 'sucesso', opcoes)
    },
    erro(texto, opcoes) {
      return this.mostrar(texto, 'erro', opcoes)
    },
    aviso(texto, opcoes) {
      return this.mostrar(texto, 'aviso', opcoes)
    },
    info(texto, opcoes) {
      return this.mostrar(texto, 'info', opcoes)
    },
    fechar(id) {
      this.toasts = this.toasts.filter((t) => t.id !== id)
    },
    // Limpa e reescreve no próximo quadro: leitores de tela só falam quando o texto da região muda
    anunciar(texto, urgente = false) {
      const campo = urgente ? 'anuncioUrgente' : 'anuncio'
      this[campo] = ''
      requestAnimationFrame(() => (this[campo] = texto))
    },
  },
})
