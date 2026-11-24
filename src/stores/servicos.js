import { defineStore } from 'pinia'
import { URLS_SERVICOS } from '../services/api'

// No plano gratuito do Render, cada serviço hiberna após 15 min sem requisições e leva até ~3 min para acordar.
// Ao abrir o site, chamamos o /actuator/health dos três em paralelo: eles acordam juntos enquanto a pessoa
// ainda está no login, e não um de cada vez no meio de uma ação (como gerar a simulação).
const PRAZO_TOTAL_MS = 4 * 60 * 1000
const PAUSA_ENTRE_TENTATIVAS_MS = 5000
// Voltando à aba depois desse tempo, os serviços podem ter hibernado de novo
const REAQUECER_APOS_MS = 10 * 60 * 1000

const NOMES = { auth: 'autenticação', banco: 'banco', motor: 'motor antifraude' }

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

// "no-cors": só importa saber que o serviço respondeu, não ler a resposta, então não depende de CORS.
// A requisição fica pendurada enquanto o Render acorda o serviço e termina quando ele está no ar.
async function acordar(url) {
  const limite = Date.now() + PRAZO_TOTAL_MS
  while (Date.now() < limite) {
    try {
      await fetch(`${url}/actuator/health`, {
        mode: 'no-cors',
        cache: 'no-store',
        signal: AbortSignal.timeout(Math.max(1000, limite - Date.now())),
      })
      return true
    } catch {
      await esperar(PAUSA_ENTRE_TENTATIVAS_MS) // fora do ar ou ainda subindo: tenta de novo
    }
  }
  return false
}

export const useServicosStore = defineStore('servicos', {
  state: () => ({
    // 'acordando' | 'pronto' | 'falhou', por serviço
    estado: { auth: 'pronto', banco: 'pronto', motor: 'pronto' },
    ultimoAquecimento: 0,
  }),
  getters: {
    prontos: (s) => Object.values(s.estado).filter((e) => e === 'pronto').length,
    total: (s) => Object.keys(s.estado).length,
    acordando: (s) => Object.values(s.estado).includes('acordando'),
    falhos: (s) =>
      Object.entries(s.estado)
        .filter(([, e]) => e === 'falhou')
        .map(([nome]) => NOMES[nome]),
  },
  actions: {
    aquecer() {
      this.ultimoAquecimento = Date.now()
      for (const [nome, url] of Object.entries(URLS_SERVICOS)) {
        if (this.estado[nome] === 'acordando') continue
        this.estado[nome] = 'acordando'
        acordar(url).then((ok) => {
          this.estado[nome] = ok ? 'pronto' : 'falhou'
        })
      }
    },
    // Chamado quando a aba volta a ficar visível
    reaquecerSeParado() {
      if (Date.now() - this.ultimoAquecimento > REAQUECER_APOS_MS) this.aquecer()
    },
  },
})
