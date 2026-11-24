<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" class="mb-2" @click="$router.back()">Voltar</v-btn>
    <v-progress-linear v-if="carregando" indeterminate color="primary" />
    <v-alert v-else-if="erro" type="warning" variant="tonal" rounded="lg">
      Não foi possível carregar esta conta. Ela pode não ter sido analisada ainda.
    </v-alert>

    <template v-else>
      <v-card variant="outlined" class="cabeca">
        <div>
          <h2>{{ detalhe.conta.titular }}</h2>
          <p>Ag {{ detalhe.conta.agencia }} · Conta {{ detalhe.conta.numero }}</p>
          <div class="chips">
            <v-chip v-if="detalhe.conta.classificacao" :color="classificacaoRisco[detalhe.conta.classificacao].cor" :prepend-icon="classificacaoRisco[detalhe.conta.classificacao].icone" label variant="tonal">
              {{ classificacaoRisco[detalhe.conta.classificacao].texto }}
            </v-chip>
            <v-chip :color="statusConta[detalhe.conta.status]?.cor" :prepend-icon="statusConta[detalhe.conta.status]?.icone" label variant="tonal">{{ statusConta[detalhe.conta.status]?.texto ?? detalhe.conta.status }}</v-chip>
          </div>
        </div>
        <v-progress-circular
          :model-value="detalhe.conta.score ?? 0"
          :color="corScore(detalhe.conta.score ?? 0)"
          :size="110"
          :width="10"
          role="img"
          :aria-label="`Score ${detalhe.conta.score ?? 'não calculado'} de 100, ${nivelScore(detalhe.conta.score).texto}`"
        >
          <span class="nota" aria-hidden="true">
            <v-icon :icon="nivelScore(detalhe.conta.score).icone" :color="nivelScore(detalhe.conta.score).cor" size="18" />
            <b>{{ detalhe.conta.score ?? '—' }}</b><small>de 100</small>
          </span>
        </v-progress-circular>
      </v-card>

      <div class="grade">
        <v-card variant="outlined" class="bloco">
          <h3>Por que esta conta foi sinalizada</h3>
          <ul v-if="analise?.motivos.length" class="motivos"><li v-for="m in analise.motivos" :key="m">{{ m }}</li></ul>
          <p v-else class="vazio">Sem motivos registrados: a conta não apresenta padrões de risco.</p>
          <template v-if="contribuicoes.length">
            <h4>Contribuição de cada fator no score</h4>
            <div v-for="f in contribuicoes" :key="f.nome" class="fator">
              <span>{{ f.nome }}</span>
              <v-progress-linear :model-value="f.largura" :color="f.valor >= 0 ? 'primary' : 'secondary'" height="6" rounded />
              <b>{{ f.valor.toFixed(2).replace('.', ',') }}</b>
            </div>
          </template>
        </v-card>

        <v-card v-if="analise" variant="outlined" class="bloco">
          <h3>Métricas da análise</h3>
          <dl class="metricas">
            <div><dt>Recebimentos</dt><dd>{{ analise.qtdRecebidas }} ({{ moeda(analise.totalRecebido) }})</dd></div>
            <div><dt>Envios</dt><dd>{{ analise.qtdEnviadas }} ({{ moeda(analise.totalEnviado) }})</dd></div>
            <div><dt>Contas que enviaram / receberam</dt><dd>{{ analise.inDegree }} / {{ analise.outDegree }}</dd></div>
            <div><dt>Taxa de repasse</dt><dd>{{ percentual(analise.taxaRepasse) }}</dd></div>
            <div><dt>Repasses em poucos minutos</dt><dd>{{ percentual(analise.fracRepasseRapido) }}</dd></div>
            <div><dt>Em ciclo de transferências</dt><dd>{{ analise.emCiclo ? 'Sim' : 'Não' }}</dd></div>
            <div><dt>Idade da conta</dt><dd>{{ analise.idadeContaDias }} dias</dd></div>
          </dl>
        </v-card>
      </div>

      <v-card variant="outlined" class="bloco">
        <h3>Rede de transferências</h3>
        <p v-if="!grafo" class="vazio">Não foi possível carregar o grafo.</p>
        <p v-else-if="grafo.nodes.length <= 1" class="vazio">Esta conta não tem transferências na janela analisada.</p>
        <svg v-else viewBox="0 0 640 380" class="grafo" role="img" aria-label="Rede de contas conectadas">
          <defs>
            <marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="#999" />
            </marker>
          </defs>
          <line v-for="e in arestas" :key="e.id" :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2" stroke="#999" stroke-width="1.2" marker-end="url(#seta)" />
          <g v-for="n in nos" :key="n.id" class="no" tabindex="0" @click="abrirConta(n)" @keydown.enter="abrirConta(n)">
            <title>{{ n.titular }} · score {{ n.score ?? '—' }}</title>
            <circle :cx="n.x" :cy="n.y" :r="n.centro ? 22 : 15" :fill="n.cor" :stroke="n.centro ? '#1c1c22' : '#fff'" stroke-width="2.5" />
            <text :x="n.x" :y="n.y + (n.centro ? 38 : 30)" text-anchor="middle" font-size="11">{{ n.rotulo }}</text>
          </g>
        </svg>
      </v-card>

      <v-card v-if="detalhe.alertas.length" variant="outlined" class="bloco">
        <h3>Alertas desta conta</h3>
        <div v-for="a in detalhe.alertas" :key="a.id" class="linha">
          <v-chip :color="statusAlerta[a.status].cor" :prepend-icon="statusAlerta[a.status].icone" size="small" variant="tonal" label>{{ statusAlerta[a.status].texto }}</v-chip>
          <span>{{ origemAlerta[a.origem] }} · score {{ a.score ?? '—' }} · {{ dataHora(a.criadoEm) }}</span>
        </div>
      </v-card>
    </template>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { classificacaoRisco, corScore, nivelScore, dataHora, moeda, origemAlerta, percentual, statusAlerta, statusConta } from '../../utils/formatar'

const COR_NO = { LARANJA: '#d7193a', SUSPEITA: '#e8a317', NORMAL: '#1f9d55' }
const NOMES_FATOR = {
  fanIn: 'Recebe de muitas contas',
  fanOut: 'Envia para muitas contas',
  taxaRepasse: 'Repassa o que recebe',
  repasseRapido: 'Repasse em poucos minutos',
  ciclo: 'Participa de ciclo',
  centralidade: 'Centralidade na rede',
  contaNova: 'Conta recente',
}

export default {
  name: 'ContaView',
  data() {
    return { detalhe: null, grafo: null, carregando: true, erro: false, classificacaoRisco, statusConta, statusAlerta, origemAlerta }
  },
  computed: {
    analise() {
      return this.detalhe?.ultimaAnalise ?? null
    },
    contribuicoes() {
      let obj = {}
      try {
        obj = JSON.parse(this.analise?.contribuicoes ?? '{}')
      } catch {
        return []
      }
      const itens = Object.entries(obj)
        .filter(([nome]) => nome !== 'intercepto')
        .map(([nome, valor]) => ({ nome: NOMES_FATOR[nome] ?? nome, valor: Number(valor) }))
        .filter((f) => Number.isFinite(f.valor) && f.valor !== 0)
      const maximo = Math.max(...itens.map((f) => Math.abs(f.valor)), 1)
      return itens.map((f) => ({ ...f, largura: (Math.abs(f.valor) / maximo) * 100 })).sort((a, b) => b.valor - a.valor)
    },
    // Layout circular: o centro no meio e os vizinhos em volta.
    nos() {
      if (!this.grafo) return []
      const outros = this.grafo.nodes.filter((n) => !n.centro)
      return this.grafo.nodes.map((n) => {
        const i = outros.indexOf(n)
        const ang = (2 * Math.PI * i) / Math.max(outros.length, 1) - Math.PI / 2
        return {
          ...n,
          x: n.centro ? 320 : 320 + 250 * Math.cos(ang),
          y: n.centro ? 180 : 180 + 130 * Math.sin(ang),
          cor: COR_NO[n.classificacao] ?? '#9aa0a6',
          rotulo: (n.titular ?? n.numero ?? '').split(' ')[0],
        }
      })
    },
    arestas() {
      const pos = Object.fromEntries(this.nos.map((n) => [n.id, n]))
      return this.grafo.edges
        .filter((e) => pos[e.source] && pos[e.target])
        .map((e) => ({ id: e.id, x1: pos[e.source].x, y1: pos[e.source].y, x2: pos[e.target].x, y2: pos[e.target].y }))
    },
  },
  watch: {
    '$route.params.id': 'carregar',
  },
  created() {
    this.carregar()
  },
  methods: {
    corScore,
    nivelScore,
    dataHora,
    moeda,
    percentual,
    async carregar() {
      const id = this.$route.params.id
      if (!id) return
      this.carregando = true
      this.erro = false
      this.grafo = null
      try {
        this.detalhe = await motorService.conta(id)
      } catch {
        this.erro = true
        this.carregando = false
        return
      }
      this.carregando = false
      try {
        this.grafo = await motorService.grafo(id, 2)
      } catch {
        this.grafo = null
      }
    },
    abrirConta(n) {
      if (!n.centro) this.$router.push(`/analista/contas/${n.id}`)
    },
  },
}
</script>

<style scoped>
.cabeca { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 20px 24px; }
.cabeca h2 { margin: 0; font-size: 1.375rem; font-weight: 600; }
.cabeca p { margin: 4px 0 10px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.chips { display: flex; gap: 8px; flex-wrap: wrap; }
.nota { display: flex; flex-direction: column; align-items: center; line-height: 1.1; }
.nota b { font-size: 1.75rem; }
.nota small { font-size: 0.6875rem; color: rgb(var(--v-theme-secondary)); }
.grade { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
.bloco { padding: 18px 20px; margin-top: 16px; }
.grade .bloco { margin-top: 0; }
.bloco h3 { margin: 0 0 12px; font-size: 1.0625rem; font-weight: 600; }
.bloco h4 { margin: 16px 0 8px; font-size: 0.875rem; }
.motivos { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 0.875rem; }
.vazio { margin: 0; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.fator { display: grid; grid-template-columns: 1fr 120px 44px; align-items: center; gap: 10px; font-size: 0.8125rem; margin-bottom: 6px; }
.fator b { text-align: right; }
.metricas { margin: 0; display: flex; flex-direction: column; gap: 8px; }
.metricas div { display: flex; justify-content: space-between; gap: 12px; font-size: 0.875rem; }
.metricas dt { color: rgb(var(--v-theme-secondary)); }
.metricas dd { margin: 0; font-weight: 600; text-align: right; }
.grafo { width: 100%; height: auto; max-height: 420px; }
.no { cursor: pointer; outline: none; }
.no:focus circle { stroke: rgb(var(--v-theme-primary)); }
.no text { fill: rgb(var(--v-theme-on-surface)); }
.linha { display: flex; align-items: center; gap: 12px; padding: 8px 0; font-size: 0.875rem; border-top: 1px solid rgba(var(--v-border-color), 0.14); }
@media (max-width: 900px) { .grade { grid-template-columns: 1fr; } .fator { grid-template-columns: 1fr 80px 44px; } }
</style>
