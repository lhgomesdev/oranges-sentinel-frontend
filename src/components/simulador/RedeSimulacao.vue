<template>
  <div class="rede">
    <v-progress-linear v-if="carregando && !dados" indeterminate color="primary" rounded />
    <v-alert v-else-if="erro" type="error" variant="tonal" rounded="lg">
      {{ erro }}
      <template #append><v-btn size="small" variant="text" @click="carregar()">Tentar de novo</v-btn></template>
    </v-alert>
    <v-card v-else-if="dados && !dados.eventos.length" variant="outlined" class="vazio">
      <v-icon icon="mdi-graph-outline" size="40" color="primary" />
      <h3>Nenhuma simulação para reproduzir</h3>
      <p>Gere uma simulação na aba "Gerar dados" para ver as contas e os Pix se movendo na rede.</p>
    </v-card>

    <template v-else-if="dados">
      <div class="barra">
        <v-btn-toggle v-model="modoCor" mandatory density="compact" variant="outlined" divided color="primary" aria-label="Cor das contas">
          <v-btn value="gabarito" size="small">Gabarito</v-btn>
          <v-btn value="motor" size="small">Classificação do motor</v-btn>
        </v-btn-toggle>
        <v-switch v-model="destacarFraude" label="Destacar fraudes" color="primary" density="compact" hide-details inset />
        <v-switch v-model="camaraLenta" label="Câmera lenta nos golpes" color="primary" density="compact" hide-details inset />
        <span class="espaco" />
        <v-btn color="primary" variant="tonal" prepend-icon="mdi-radar" :loading="analisando" @click="analisar">
          Rodar análise do motor
        </v-btn>
      </div>
      <v-alert v-if="msgAnalise" :type="msgAnalise.tipo" variant="tonal" density="compact" rounded="lg" class="mb-3" closable @click:close="msgAnalise = null">
        {{ msgAnalise.texto }}
      </v-alert>

      <div class="corpo">
        <v-card variant="outlined" class="palco">
          <div class="tela">
            <GrafoAnimado
              :rede="dados"
              :tempo="tempo"
              :versao-busca="versaoBusca"
              :modo-cor="modoCor"
              :destacar-fraude="destacarFraude"
              :selecionado="selecionado"
              @selecionar="selecionado = $event"
            />
            <span v-if="lentoAgora" class="selo-lento"><v-icon icon="mdi-motion-pause-outline" size="14" /> Golpe em andamento: câmera lenta</span>
          </div>
          <p class="narracao" aria-live="polite">{{ narracao || 'Os movimentos de fraude são narrados aqui durante a reprodução.' }}</p>
          <LinhaDoTempo
            v-model:velocidade="velocidade"
            class="controles"
            :tempo="tempo"
            :inicio="dados.inicio"
            :fim="dados.fim"
            :tocando="tocando"
            :velocidades="VELOCIDADES"
            :marcadores="dados.redes"
            @alternar="alternar"
            @buscar="buscar"
          />
        </v-card>

        <aside class="painel">
          <div class="numeros">
            <div v-for="c in contadores" :key="c.texto" class="numero">
              <small>{{ c.texto }}</small><b>{{ c.valor }}</b>
            </div>
          </div>

          <v-card v-if="no" variant="outlined" class="cartao">
            <div class="cartao-topo">
              <div>
                <b>{{ no.titular }}</b>
                <small>{{ papel(no) }}</small>
              </div>
              <v-btn icon="mdi-close" variant="text" size="x-small" aria-label="Fechar detalhes" @click="selecionado = null" />
            </div>
            <dl>
              <dt>Recebeu</dt><dd>{{ moeda(resumoNo.recebido) }}</dd>
              <dt>Enviou</dt><dd>{{ moeda(resumoNo.enviado) }}</dd>
              <dt>Sacou</dt><dd>{{ moeda(resumoNo.sacado) }}</dd>
              <dt>Contas que enviaram</dt><dd>{{ resumoNo.remetentes }}</dd>
              <dt>Score do motor</dt>
              <dd>
                <template v-if="no.score != null">{{ no.score }} · {{ classificacaoRisco[no.classificacao]?.texto ?? no.classificacao }}</template>
                <template v-else>não analisada</template>
              </dd>
            </dl>
            <small class="obs">Valores até {{ dataHoraCurta(tempo) }}.</small>
            <v-btn variant="text" color="primary" size="small" :to="`/analista/contas/${no.id}`" append-icon="mdi-arrow-right">Abrir conta</v-btn>
          </v-card>

          <v-card variant="outlined" class="cartao">
            <b class="titulo-legenda">Legenda</b>
            <ul class="legenda">
              <template v-if="modoCor === 'gabarito'">
                <li><span class="amostra circulo legitimo" />Conta legítima</li>
                <li><span class="amostra circulo empresa" />Empresa ou comércio</li>
              </template>
              <template v-else>
                <li><span class="amostra circulo normal" />Normal</li>
                <li><span class="amostra circulo suspeita" />Suspeita</li>
                <li><span class="amostra circulo laranja-motor" />Laranja</li>
                <li><span class="amostra circulo tracejado" />Laranja de verdade (gabarito)</li>
              </template>
              <li v-for="f in formas" :key="f.forma"><span class="amostra" :class="[f.forma, modoCor === 'gabarito' ? 'laranja' : 'neutra']" />{{ f.texto }}</li>
              <li><span class="amostra particula" />Pix · <span class="amostra saque" />Saque</li>
            </ul>
            <small class="obs">
              {{ modoCor === 'gabarito'
                ? 'Gabarito: o papel verdadeiro de cada conta na simulação.'
                : 'Classificação do motor sobre o histórico inteiro, não só até o instante da reprodução.' }}
              O tamanho cresce com o volume movimentado.
            </small>
          </v-card>
        </aside>
      </div>
    </template>
  </div>
</template>

<script>
import { markRaw } from 'vue'
import GrafoAnimado from './GrafoAnimado.vue'
import LinhaDoTempo from './LinhaDoTempo.vue'
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'
import { classificacaoRisco, moeda } from '../../utils/formatar'
import { CENARIOS, contarAte, dataHoraCurta, prepararRede } from '../../utils/redeSimulacao'

const HORA_MS = 3600000
// Tempo simulado por segundo real
const VELOCIDADES = [
  { chave: '1h', texto: '1 h/s', ms: HORA_MS },
  { chave: '6h', texto: '6 h/s', ms: 6 * HORA_MS },
  { chave: '1d', texto: '1 dia/s', ms: 24 * HORA_MS },
  { chave: '3d', texto: '3 dias/s', ms: 72 * HORA_MS },
]
const VELOCIDADE_LENTA_MS = 2 * HORA_MS
// Há golpe "em andamento" se algum evento de fraude cai a menos de 45 min (simulados) do instante atual
const VIZINHANCA_GOLPE_MS = 45 * 60000
const INTERVALO_NARRACAO_MS = 1400

const inteiro = new Intl.NumberFormat('pt-BR')
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
// Contadores em cartões estreitos: a partir de R$ 100 mil, "R$ 1,2 mi"
const moedaCurta = (v) => (v >= 100000 ? `R$ ${compacto.format(v)}` : moeda(v))

export default {
  name: 'RedeSimulacao',
  components: { GrafoAnimado, LinhaDoTempo },
  data() {
    return {
      VELOCIDADES,
      dados: null,
      carregando: false,
      erro: '',
      tempo: 0,
      tocando: false,
      velocidade: '1d',
      versaoBusca: 0,
      modoCor: 'gabarito',
      destacarFraude: false,
      camaraLenta: true,
      selecionado: null,
      narracao: '',
      analisando: false,
      msgAnalise: null,
      classificacaoRisco,
      formas: ['FUNIL', 'DISPERSAO', 'CADEIA', 'CICLO'].map((c) => ({ forma: CENARIOS[c].forma, texto: `Laranja · ${CENARIOS[c].texto}` })),
    }
  },
  computed: {
    indice() {
      return this.dados ? contarAte(this.dados.tempos, this.tempo) : 0
    },
    lentoAgora() {
      if (!this.dados || !this.camaraLenta) return false
      const t = this.dados.temposFraude
      return contarAte(t, this.tempo + VIZINHANCA_GOLPE_MS) > contarAte(t, this.tempo - VIZINHANCA_GOLPE_MS)
    },
    velocidadeEfetiva() {
      const ms = VELOCIDADES.find((v) => v.chave === this.velocidade).ms
      return this.lentoAgora ? Math.min(ms, VELOCIDADE_LENTA_MS) : ms
    },
    contadores() {
      const d = this.dados
      const k = this.indice
      const itens = [
        { texto: 'Pix processados', valor: inteiro.format(d.pixAcum[k]) },
        { texto: 'Volume em Pix', valor: moedaCurta(d.volumeAcum[k]) },
        { texto: 'Dinheiro em esquemas', valor: moedaCurta(d.fraudeAcum[k]) },
        { texto: 'Laranjas em ação', valor: `${contarAte(d.inicioLaranjas, this.tempo)} de ${d.totalLaranjas}` },
      ]
      if (this.modoCor === 'motor') {
        const pegas = d.nos.filter((n) => n.ehLaranja && n.classificacao === 'LARANJA').length
        const alarmes = d.nos.filter((n) => !n.ehLaranja && n.classificacao === 'LARANJA').length
        itens.push({ texto: 'Pegas pelo motor', valor: `${pegas} de ${d.totalLaranjas}` })
        itens.push({ texto: 'Falsos alarmes', valor: inteiro.format(alarmes) })
      }
      return itens
    },
    no() {
      return this.selecionado == null ? null : this.dados.nos[this.selecionado]
    },
    resumoNo() {
      const r = { recebido: 0, enviado: 0, sacado: 0, remetentes: 0 }
      if (!this.no) return r
      const remetentes = new Set()
      for (const k of this.dados.porNo[this.selecionado]) {
        if (k >= this.indice) break
        const e = this.dados.eventos[k]
        if (e.saque) r.sacado += e.valor
        else if (e.d === this.selecionado) {
          r.recebido += e.valor
          remetentes.add(e.o)
        } else r.enviado += e.valor
      }
      r.remetentes = remetentes.size
      return r
    },
  },
  created() {
    this.carregar()
  },
  mounted() {
    let anterior = performance.now()
    const quadro = (agora) => {
      const dt = Math.min(agora - anterior, 100) / 1000
      anterior = agora
      if (this.tocando && this.dados) {
        const proximo = this.tempo + dt * this.velocidadeEfetiva
        if (proximo >= this.dados.fim) {
          this.tempo = this.dados.fim
          this.tocando = false
        } else this.tempo = proximo
        this.narrar(agora)
      }
      this.raf = requestAnimationFrame(quadro)
    }
    this.raf = requestAnimationFrame(quadro)
  },
  beforeUnmount() {
    cancelAnimationFrame(this.raf)
  },
  methods: {
    moeda,
    dataHoraCurta,
    async carregar(manterTempo = false) {
      this.carregando = true
      this.erro = ''
      try {
        const rede = await motorService.redeSimulacao()
        const tempoAnterior = this.tempo
        this.dados = markRaw(prepararRede(rede))
        this.tempo = manterTempo ? Math.min(Math.max(tempoAnterior, this.dados.inicio), this.dados.fim) : this.dados.inicio
        this.versaoBusca++
      } catch (e) {
        this.erro = mensagemDeErro(e, 'Não foi possível carregar a rede simulada.')
      } finally {
        this.carregando = false
      }
    },
    alternar() {
      if (!this.tocando && this.tempo >= this.dados.fim) this.buscar(this.dados.inicio)
      this.tocando = !this.tocando
    },
    buscar(t) {
      this.tempo = t
      this.versaoBusca++
      this.narracao = ''
      this.ultimaNarrada = null
    },
    papel(no) {
      if (!no.ehLaranja) return no.vitima ? `${CENARIOS[no.cenario].texto} · vítima de golpe` : CENARIOS[no.cenario]?.texto
      return `Laranja · ${this.dados.redePorNumero.get(no.rede)?.nome}`
    },
    // Uma frase sobre o último movimento de fraude: dá contexto na apresentação e serve a leitores de tela
    narrar(agora) {
      if (agora - (this.ultimaNarracao ?? 0) < INTERVALO_NARRACAO_MS) return
      const k = contarAte(this.dados.temposFraude, this.tempo) - 1
      if (k < 0) return
      const e = this.dados.eventosFraude[k]
      if (e === this.ultimaNarrada) return
      this.ultimaNarrada = e
      this.ultimaNarracao = agora
      const nos = this.dados.nos
      const o = nos[e.o]
      const d = e.d >= 0 ? nos[e.d] : null
      const laranja = o.ehLaranja ? o : d
      const rede = this.dados.redePorNumero.get(laranja.rede)?.nome ?? 'Fraude'
      const quando = dataHoraCurta(e.t)
      let frase
      if (e.saque) frase = `${o.titular} sacou ${moeda(e.valor)}`
      else if (!o.ehLaranja) frase = `${o.titular} (vítima) enviou ${moeda(e.valor)} para ${d.titular}`
      else if (d.ehLaranja) frase = `${o.titular} repassou ${moeda(e.valor)} para ${d.titular}`
      else frase = `${o.titular} enviou ${moeda(e.valor)} para ${d.titular}`
      this.narracao = `${quando} · ${rede}: ${frase}`
    },
    async analisar() {
      this.analisando = true
      this.msgAnalise = null
      try {
        const r = await motorService.executarAnalise()
        await this.carregar(true)
        this.modoCor = 'motor'
        this.msgAnalise = {
          tipo: 'success',
          texto: `Análise concluída: ${r.laranjas} contas classificadas como laranja e ${r.ciclos} ciclos encontrados. As cores agora mostram a classificação do motor.`,
        }
      } catch (e) {
        this.msgAnalise = { tipo: 'error', texto: mensagemDeErro(e, 'Não foi possível rodar a análise agora.') }
      } finally {
        this.analisando = false
      }
    },
  },
}
</script>

<style scoped>
.barra { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 12px; }
.barra .v-switch { flex: none; }
.espaco { flex: 1; }
.corpo { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; align-items: start; }
.palco { overflow: hidden; }
.tela { position: relative; height: 560px; }
.controles { padding: 10px 16px 12px; border-top: 1px solid rgba(var(--v-border-color), 0.12); }
.selo-lento {
  position: absolute; top: 12px; left: 12px; display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px;
  border-radius: 999px; font-size: 0.75rem; font-weight: 600; background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary));
}
.narracao {
  margin: 0; padding: 8px 16px; font-size: 0.8125rem; text-align: center; color: rgb(var(--v-theme-secondary));
  border-top: 1px solid rgba(var(--v-border-color), 0.12); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.painel { display: flex; flex-direction: column; gap: 12px; }
.numeros { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.numero { display: flex; flex-direction: column; padding: 10px 12px; border-radius: 12px; background: rgb(var(--v-theme-rose)); min-width: 0; }
.numero small { font-size: 0.75rem; color: rgb(var(--v-theme-secondary)); }
.numero b { font-size: 1rem; white-space: nowrap; }
.cartao { padding: 14px 16px; }
.cartao-topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.cartao-topo div { display: flex; flex-direction: column; }
.cartao-topo small { color: rgb(var(--v-theme-secondary)); }
dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 12px 0 6px; font-size: 0.8125rem; }
dt { color: rgb(var(--v-theme-secondary)); }
dd { margin: 0; text-align: right; font-weight: 600; }
.obs { display: block; font-size: 0.75rem; color: rgb(var(--v-theme-secondary)); margin-top: 6px; }
.titulo-legenda { font-size: 0.875rem; }
.legenda { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-direction: column; gap: 6px; font-size: 0.8125rem; }
.legenda li { display: flex; align-items: center; gap: 8px; }
.amostra { display: inline-block; width: 12px; height: 12px; flex: none; }
.circulo { border-radius: 50%; }
.legitimo { background: #a3a9b1; }
.empresa { background: #6b7280; }
.normal { background: #1f9d55; }
.suspeita { background: #e8a317; }
.laranja-motor { background: #d7193a; }
.tracejado { border: 1.5px dashed rgb(var(--v-theme-on-surface)); }
.laranja { background: #E8710A; }
.neutra { background: rgb(var(--v-theme-secondary)); }
.triangulo { clip-path: polygon(50% 0, 100% 100%, 0 100%); }
.losango { clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
.quadrado { border-radius: 1px; width: 11px; height: 11px; }
.anel { border-radius: 50%; background: transparent !important; border: 3.5px solid #E8710A; }
.neutra.anel { border-color: rgb(var(--v-theme-secondary)); }
.particula { width: 8px; height: 8px; border-radius: 50%; background: rgb(var(--v-theme-primary)); }
.saque { width: 8px; height: 8px; background: rgb(var(--v-theme-primary)); margin-left: 4px; }
.vazio { padding: 40px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.vazio h3 { margin: 4px 0 0; }
.vazio p { margin: 0; color: rgb(var(--v-theme-secondary)); max-width: 440px; }
@media (max-width: 1100px) {
  .corpo { grid-template-columns: 1fr; }
  .numeros { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
}
@media (max-width: 700px) { .tela { height: 420px; } }
</style>
