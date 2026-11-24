<template>
  <div ref="caixa" class="grafo-animado" :class="{ apontando: hover }">
    <canvas
      ref="canvas"
      role="img"
      :aria-label="`Rede simulada com ${rede.nos.length} contas e ${rede.redes.length} esquemas de fraude`"
      @mousemove="mover"
      @mouseleave="hover = null"
      @click="$emit('selecionar', hover ? hover.i : null)"
    />
    <div v-if="hover" class="dica" :style="{ left: `${hover.x}px`, top: `${hover.y}px` }">
      <b>{{ hover.no.titular }}</b>
      <span>{{ descricao(hover.no) }}</span>
      <span>Movimentou {{ moeda(hover.volume) }} até agora</span>
      <span v-if="hover.no.score != null">Score do motor: {{ hover.no.score }} ({{ hover.no.classificacao }})</span>
    </div>
  </div>
</template>

<script>
import { CENARIOS } from '../../utils/redeSimulacao'
import { moeda } from '../../utils/formatar'

// Cores por tema. Arestas em "r,g,b" para variar a transparência sem trocar a cor.
const PALETAS = {
  claro: {
    texto: '#1f2328', legitimo: '#a3a9b1', empresa: '#6b7280', laranja: '#E8710A',
    aresta: '156,163,175', arestaFraude: '215,25,58', particula: '#64748b', particulaFraude: '#D7193A',
    NORMAL: '#1f9d55', SUSPEITA: '#e8a317', LARANJA: '#d7193a', semAnalise: '#c4c7cc', destaque: '#D7193A',
  },
  escuro: {
    texto: '#e8eaed', legitimo: '#6b7280', empresa: '#9aa3ad', laranja: '#F59E3B',
    aresta: '120,128,140', arestaFraude: '239,74,104', particula: '#94a3b8', particulaFraude: '#EF4A68',
    NORMAL: '#34c77b', SUSPEITA: '#f2b84b', LARANJA: '#EF4A68', semAnalise: '#4b5058', destaque: '#EF4A68',
  },
  // Alto contraste: fundo preto, fraude em amarelo; as formas por cenário seguem distinguindo sem cor
  altoContraste: {
    texto: '#FFFFFF', legitimo: '#BDBDBD', empresa: '#FFFFFF', laranja: '#FFFF00',
    aresta: '255,255,255', arestaFraude: '255,255,0', particula: '#BDBDBD', particulaFraude: '#FFFF00',
    NORMAL: '#3DFF8A', SUSPEITA: '#FFB000', LARANJA: '#FF7A7A', semAnalise: '#555555', destaque: '#FFFF00',
  },
}

const DURACAO_PIX_MS = 900
const DURACAO_SAQUE_MS = 1100
const BRILHO_ARESTA_MS = 1600
const PULSO_MS = 650
const MAX_PARTICULAS = 600
// Ciclo "fechado": todas as arestas do ciclo usadas nas últimas 6 horas simuladas
const JANELA_CICLO_MS = 6 * 3600 * 1000

export default {
  name: 'GrafoAnimado',
  inject: { temaAtual: { default: 'claro' } },
  props: {
    // Saída de prepararRede (marcada com markRaw pelo pai)
    rede: { type: Object, required: true },
    tempo: { type: Number, required: true },
    // Incrementado pelo pai a cada salto na linha do tempo: o avanço seguinte não gera partículas
    versaoBusca: { type: Number, default: 0 },
    modoCor: { type: String, default: 'gabarito' },
    destacarFraude: { type: Boolean, default: false },
    selecionado: { type: Number, default: null },
  },
  emits: ['selecionar'],
  data: () => ({ hover: null }),
  watch: {
    rede() {
      this.reiniciar()
      this.ajustar()
    },
    versaoBusca() {
      this.silencioso = true
    },
  },
  mounted() {
    this.ctx = this.$refs.canvas.getContext('2d')
    this.reiniciar()
    this.observador = new ResizeObserver(() => this.ajustar())
    this.observador.observe(this.$refs.caixa)
    this.ajustar()
    const quadro = () => {
      this.desenhar()
      this.raf = requestAnimationFrame(quadro)
    }
    this.raf = requestAnimationFrame(quadro)
  },
  beforeUnmount() {
    cancelAnimationFrame(this.raf)
    this.observador?.disconnect()
  },
  methods: {
    moeda,
    descricao(no) {
      const cenario = CENARIOS[no.cenario]?.texto ?? no.cenario
      if (!no.ehLaranja) return no.vitima ? `${cenario} · vítima de golpe` : cenario
      return `Laranja · ${this.rede.redePorNumero.get(no.rede)?.nome ?? cenario}`
    },

    // Estado da reprodução fora da reatividade do Vue: muda a cada quadro e só o canvas o lê.
    reiniciar() {
      const { nos } = this.rede
      this.px = new Float32Array(nos.length)
      this.py = new Float32Array(nos.length)
      this.raio = new Float32Array(nos.length)
      this.limparReproducao()
    },

    // Volta ao início da reprodução sem perder as posições na tela
    limparReproducao() {
      const { nos, arestas } = this.rede
      this.volume = new Float64Array(nos.length)
      this.chegada = new Float64Array(nos.length).fill(-Infinity)
      this.ultimaSim = new Float64Array(arestas.length).fill(-Infinity)
      this.ultimaReal = new Float64Array(arestas.length).fill(-Infinity)
      this.ponteiro = 0
      this.tempoAnterior = -Infinity
      this.particulas = []
      this.silencioso = true
    },

    avancar(tempo, agora) {
      let silencioso = this.silencioso
      this.silencioso = false
      if (tempo < this.tempoAnterior) {
        this.limparReproducao()
        this.silencioso = false
        silencioso = true
      }
      this.tempoAnterior = tempo
      const { eventos } = this.rede
      const de = this.ponteiro
      while (this.ponteiro < eventos.length && eventos[this.ponteiro].t <= tempo) {
        const e = eventos[this.ponteiro++]
        this.volume[e.o] += e.valor
        if (e.d >= 0) this.volume[e.d] += e.valor
        if (e.a >= 0) this.ultimaSim[e.a] = e.t
      }
      if (silencioso) return
      // Em velocidade alta podem passar centenas de eventos num quadro: anima só os mais recentes
      for (let k = Math.max(de, this.ponteiro - 200); k < this.ponteiro; k++) {
        const e = eventos[k]
        const duracao = e.saque ? DURACAO_SAQUE_MS : DURACAO_PIX_MS
        this.particulas.push({ e, inicio: agora, duracao })
        if (e.a >= 0) this.ultimaReal[e.a] = agora
        if (e.d >= 0) this.chegada[e.d] = agora + duracao
      }
      if (this.particulas.length > MAX_PARTICULAS) this.particulas.splice(0, this.particulas.length - MAX_PARTICULAS)
    },

    ajustar() {
      const caixa = this.$refs.caixa
      if (!caixa) return
      const largura = caixa.clientWidth
      const altura = caixa.clientHeight
      const dpr = window.devicePixelRatio || 1
      const canvas = this.$refs.canvas
      canvas.width = Math.round(largura * dpr)
      canvas.height = Math.round(altura * dpr)
      this.largura = largura
      this.altura = altura
      this.dpr = dpr

      const { nos } = this.rede
      if (!nos.length) return
      const xs = nos.map((n) => n.x)
      const ys = nos.map((n) => n.y)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const margem = 36
      this.escala = Math.min((largura - 2 * margem) / Math.max(x1 - x0, 1), (altura - 2 * margem - 16) / Math.max(y1 - y0, 1))
      this.ox = largura / 2 - ((x0 + x1) / 2) * this.escala
      this.oy = altura / 2 - ((y0 + y1) / 2) * this.escala + 8
      for (const n of nos) {
        this.px[n.i] = this.ox + n.x * this.escala
        this.py[n.i] = this.oy + n.y * this.escala
      }
    },

    paleta() {
      return PALETAS[this.temaAtual] ?? PALETAS.claro
    },

    corNo(n, p) {
      if (this.modoCor === 'motor') return p[n.classificacao] ?? p.semAnalise
      if (n.ehLaranja) return p.laranja
      return n.cenario === 'CLIENTE_NORMAL' ? p.legitimo : p.empresa
    },

    desenhar() {
      const ctx = this.ctx
      if (!ctx || !this.largura) return
      const agora = performance.now()
      this.avancar(this.tempo, agora)

      const p = this.paleta()
      const { nos, arestas, redes } = this.rede
      const { px, py } = this
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
      ctx.clearRect(0, 0, this.largura, this.altura)

      // Arestas já usadas até o instante atual: traço fraco; as usadas agora brilham e vão apagando
      const tracoFraco = (fraude) => {
        ctx.beginPath()
        for (let k = 0; k < arestas.length; k++) {
          const a = arestas[k]
          if (a.fraude !== fraude || this.ultimaSim[k] === -Infinity) continue
          ctx.moveTo(px[a.o], py[a.o])
          ctx.lineTo(px[a.d], py[a.d])
        }
        ctx.stroke()
      }
      ctx.lineWidth = 1
      ctx.strokeStyle = `rgba(${p.aresta},${this.destacarFraude ? 0.03 : 0.1})`
      tracoFraco(false)
      ctx.strokeStyle = `rgba(${p.arestaFraude},0.3)`
      tracoFraco(true)
      for (let k = 0; k < arestas.length; k++) {
        const brilho = 1 - (agora - this.ultimaReal[k]) / BRILHO_ARESTA_MS
        if (brilho <= 0) continue
        const a = arestas[k]
        if (this.destacarFraude && !a.fraude) continue
        ctx.lineWidth = a.fraude ? 2.2 : 1.4
        ctx.strokeStyle = `rgba(${a.fraude ? p.arestaFraude : p.aresta},${(a.fraude ? 0.85 : 0.5) * brilho})`
        ctx.beginPath()
        ctx.moveTo(px[a.o], py[a.o])
        ctx.lineTo(px[a.d], py[a.d])
        ctx.stroke()
      }

      // Ligações da conta selecionada
      if (this.selecionado != null) {
        ctx.lineWidth = 1.6
        ctx.strokeStyle = p.destaque
        ctx.globalAlpha = 0.7
        ctx.beginPath()
        for (let k = 0; k < arestas.length; k++) {
          const a = arestas[k]
          if ((a.o !== this.selecionado && a.d !== this.selecionado) || this.ultimaSim[k] === -Infinity) continue
          ctx.moveTo(px[a.o], py[a.o])
          ctx.lineTo(px[a.d], py[a.d])
        }
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      // Ciclo fechado: todas as arestas do anel percorridas há pouco → contorno grosso
      for (const r of redes) {
        if (r.cenario !== 'CICLO' || !r.arestas.length) continue
        const fechado = r.arestas.every((k) => this.ultimaSim[k] >= this.tempo - JANELA_CICLO_MS)
        if (!fechado) continue
        ctx.lineWidth = 5
        ctx.strokeStyle = `rgba(${p.arestaFraude},0.35)`
        ctx.beginPath()
        for (const k of r.arestas) {
          const a = arestas[k]
          ctx.moveTo(px[a.o], py[a.o])
          ctx.lineTo(px[a.d], py[a.d])
        }
        ctx.stroke()
      }

      // Contas
      for (const n of nos) {
        const i = n.i
        const v = this.volume[i]
        const ativo = v > 0
        let r = (n.cenario === 'CLIENTE_NORMAL' ? 3 : 4) + Math.min(7, Math.log10(1 + v / 100) * 2.2)
        if (n.ehLaranja) r += 1
        this.raio[i] = r
        let alfa = ativo ? 1 : 0.22
        if (this.destacarFraude && !n.ehLaranja) alfa *= n.vitima ? 0.6 : 0.18
        ctx.globalAlpha = alfa
        ctx.fillStyle = this.corNo(n, p)
        this.forma(ctx, CENARIOS[n.cenario]?.forma ?? 'circulo', px[i], py[i], r, p)

        // No modo motor, anel tracejado marca as laranjas verdadeiras: mostra acertos e o que escapou
        if (this.modoCor === 'motor' && n.ehLaranja) {
          ctx.setLineDash([2, 2])
          ctx.lineWidth = 1.2
          ctx.strokeStyle = p.texto
          ctx.beginPath()
          ctx.arc(px[i], py[i], r + 3, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        }
        const desdeChegada = agora - this.chegada[i]
        if (desdeChegada > 0 && desdeChegada < PULSO_MS) {
          const q = desdeChegada / PULSO_MS
          ctx.globalAlpha = (1 - q) * 0.8
          ctx.lineWidth = 1.5
          ctx.strokeStyle = n.ehLaranja ? p.particulaFraude : p.particula
          ctx.beginPath()
          ctx.arc(px[i], py[i], r + 2 + q * 10, 0, Math.PI * 2)
          ctx.stroke()
        }
        if (i === this.selecionado) {
          ctx.globalAlpha = 1
          ctx.lineWidth = 2
          ctx.strokeStyle = p.destaque
          ctx.beginPath()
          ctx.arc(px[i], py[i], r + 5, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1

      // Partículas: cada Pix corre pela aresta; cada saque sai da conta para fora da rede
      const vivas = []
      for (const q of this.particulas) {
        const t = (agora - q.inicio) / q.duracao
        if (t >= 1) continue
        vivas.push(q)
        const e = q.e
        if (this.destacarFraude && !e.fraude) continue
        const s = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        const tamanho = 1.6 + Math.log10(e.valor + 1) * 0.7
        ctx.fillStyle = e.fraude ? p.particulaFraude : p.particula
        if (e.saque) {
          const dx = px[e.o] - this.largura / 2
          const dy = py[e.o] - this.altura / 2
          const d = Math.hypot(dx, dy) || 1
          ctx.globalAlpha = 1 - t
          const x = px[e.o] + (dx / d) * 30 * s
          const y = py[e.o] + (dy / d) * 30 * s
          ctx.fillRect(x - tamanho, y - tamanho, tamanho * 2, tamanho * 2)
        } else {
          ctx.globalAlpha = e.fraude ? 1 : 0.85
          ctx.beginPath()
          ctx.arc(px[e.o] + (px[e.d] - px[e.o]) * s, py[e.o] + (py[e.d] - py[e.o]) * s, tamanho, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      this.particulas = vivas
      ctx.globalAlpha = 1

      // Nome de cada esquema acima da sua ilha
      ctx.font = '600 11px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = p.texto
      for (const r of redes) {
        ctx.globalAlpha = r.inicio <= this.tempo ? 0.85 : 0.35
        ctx.fillText(r.nome, this.ox + r.cx * this.escala, this.oy + r.topo * this.escala - 14)
      }
      ctx.globalAlpha = 1
    },

    forma(ctx, forma, x, y, r, p) {
      ctx.beginPath()
      if (forma === 'triangulo') {
        const s = r * 1.25
        ctx.moveTo(x, y - s)
        ctx.lineTo(x + s * 0.95, y + s * 0.7)
        ctx.lineTo(x - s * 0.95, y + s * 0.7)
        ctx.closePath()
      } else if (forma === 'losango') {
        const s = r * 1.3
        ctx.moveTo(x, y - s)
        ctx.lineTo(x + s, y)
        ctx.lineTo(x, y + s)
        ctx.lineTo(x - s, y)
        ctx.closePath()
      } else if (forma === 'quadrado') {
        const s = r * 0.95
        ctx.rect(x - s, y - s, s * 2, s * 2)
      } else {
        ctx.arc(x, y, r, 0, Math.PI * 2)
      }
      ctx.fill()
      if (forma === 'anel') {
        // Ciclo: círculo com miolo vazado
        ctx.save()
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'destination-out'
        ctx.beginPath()
        ctx.arc(x, y, r * 0.45, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      if (forma !== 'circulo' && this.temaAtual === 'altoContraste') {
        ctx.lineWidth = 1
        ctx.strokeStyle = p.texto
        ctx.stroke()
      }
    },

    mover(ev) {
      const caixa = this.$refs.caixa.getBoundingClientRect()
      const x = ev.clientX - caixa.left
      const y = ev.clientY - caixa.top
      let melhor = -1
      let distancia = Infinity
      for (let i = 0; i < this.px.length; i++) {
        const d = Math.hypot(this.px[i] - x, this.py[i] - y)
        if (d < this.raio[i] + 5 && d < distancia) {
          melhor = i
          distancia = d
        }
      }
      if (melhor < 0) {
        this.hover = null
        return
      }
      // A dica abre para o lado com mais espaço
      const dx = x > this.largura - 240 ? -232 : 14
      this.hover = { i: melhor, no: this.rede.nos[melhor], volume: this.volume[melhor], x: x + dx, y: Math.max(8, y - 12) }
    },
  },
}
</script>

<style scoped>
.grafo-animado { position: relative; width: 100%; height: 100%; }
.grafo-animado.apontando { cursor: pointer; }
canvas { display: block; width: 100%; height: 100%; }
.dica {
  position: absolute; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; width: 220px;
  padding: 10px 12px; border-radius: 10px; font-size: 0.75rem; background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface)); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
  border: 1px solid rgba(var(--v-border-color), 0.14);
}
.dica b { font-size: 0.8125rem; }
.dica span { color: rgb(var(--v-theme-secondary)); }
</style>
