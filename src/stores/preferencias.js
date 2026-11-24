import { defineStore } from 'pinia'

// Escalas do texto (A− / A+), aplicadas no font-size da raiz: todo o texto usa rem e acompanha.
export const ESCALAS_FONTE = [0.875, 1, 1.125, 1.25, 1.375, 1.5]
const ESCALA_PADRAO = 1
const TEMAS = ['claro', 'escuro', 'altoContraste']

function ler(chave) {
  try {
    return localStorage.getItem(chave)
  } catch {
    return null // sem armazenamento (janela privada etc.): vale só nesta visita
  }
}

function gravar(chave, valor) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    /* idem */
  }
}

function temaInicial() {
  const salvo = ler('os.tema')
  if (salvo === 'pretoBranco') return 'altoContraste' // nome antigo do modo de contraste
  if (TEMAS.includes(salvo)) return salvo
  if (window.matchMedia?.('(prefers-contrast: more)').matches) return 'altoContraste'
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
}

function escalaInicial() {
  const salvo = ler('os.fonte')
  if (salvo === null || salvo === '') return ESCALA_PADRAO // Number(null) seria 0, a menor escala
  const i = Number(salvo)
  return Number.isInteger(i) && i >= 0 && i < ESCALAS_FONTE.length ? i : ESCALA_PADRAO
}

export const usePreferenciasStore = defineStore('preferencias', {
  state: () => ({ tema: temaInicial(), escala: escalaInicial() }),
  getters: {
    altoContraste: (s) => s.tema === 'altoContraste',
    escuro: (s) => s.tema === 'escuro',
    percentualFonte: (s) => Math.round(ESCALAS_FONTE[s.escala] * 100),
    podeDiminuir: (s) => s.escala > 0,
    podeAumentar: (s) => s.escala < ESCALAS_FONTE.length - 1,
    fontePadrao: (s) => s.escala === ESCALA_PADRAO,
  },
  actions: {
    definirTema(tema) {
      this.tema = tema
      gravar('os.tema', tema)
    },
    alternarContraste() {
      this.definirTema(this.altoContraste ? 'claro' : 'altoContraste')
    },
    alternarEscuro() {
      this.definirTema(this.escuro ? 'claro' : 'escuro')
    },
    mudarFonte(passo) {
      this.definirEscala(this.escala + passo)
    },
    definirEscala(i) {
      this.escala = Math.min(ESCALAS_FONTE.length - 1, Math.max(0, i))
      gravar('os.fonte', String(this.escala))
      this.aplicarFonte()
    },
    restaurarFonte() {
      this.definirEscala(ESCALA_PADRAO)
    },
    aplicarFonte() {
      document.documentElement.style.fontSize = `${ESCALAS_FONTE[this.escala] * 100}%`
    },
  },
})
