<template>
  <div>
    <p class="eyebrow">MOVIMENTAÇÕES</p>
    <h2 class="titulo">Extrato</h2>
    <p class="subtitulo">Conta {{ conta.numero }} · toque numa movimentação para ver o comprovante.</p>

    <v-card variant="outlined" class="filtros" role="search" aria-label="Filtrar extrato">
      <v-text-field
        v-model="busca"
        label="Buscar por nome ou descrição"
        prepend-inner-icon="mdi-magnify"
        clearable
        hide-details
        density="compact"
        @update:model-value="buscarComPausa"
      />

      <div class="linha">
        <div class="campo-periodo">
          <span id="rotulo-periodo" class="rotulo">Período</span>
          <v-btn-toggle
            v-model="periodo"
            mandatory
            density="compact"
            variant="outlined"
            divided
            color="primary"
            aria-labelledby="rotulo-periodo"
            @update:model-value="aplicar"
          >
            <v-btn v-for="p in PERIODOS" :key="p.valor" :value="p.valor" size="small">{{ p.texto }}</v-btn>
          </v-btn-toggle>
        </div>
        <v-select v-model="tipo" :items="TIPOS" item-title="texto" item-value="valor" label="Tipo" density="compact" hide-details @update:model-value="aplicar" />
        <v-select v-model="status" :items="STATUS" item-title="texto" item-value="valor" label="Situação" density="compact" hide-details @update:model-value="aplicar" />
      </div>

      <div v-if="periodo === 'personalizado'" class="linha datas">
        <v-text-field v-model="de" type="date" label="De" density="compact" :max="hoje" :error-messages="erroDatas" @update:model-value="aplicar" />
        <v-text-field v-model="ate" type="date" label="Até" density="compact" :max="hoje" @update:model-value="aplicar" />
      </div>

      <div class="rodape-filtros">
        <!-- Lido pelo leitor de tela a cada filtro aplicado -->
        <p class="contagem" aria-live="polite">{{ textoContagem }}</p>
        <v-btn v-if="filtrosAtivos" variant="text" size="small" prepend-icon="mdi-filter-remove-outline" @click="limpar">Limpar filtros</v-btn>
      </div>
    </v-card>

    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar o extrato. Tente de novo em instantes.</p>
      <div v-else-if="!transacoes.length" class="vazio">
        <p>{{ filtrosAtivos ? 'Nenhuma movimentação com esses filtros.' : `Nenhuma movimentação ${descricaoPeriodo}.` }}</p>
        <v-btn v-if="filtrosAtivos" variant="outlined" size="small" @click="limpar">Limpar filtros</v-btn>
      </div>
      <TransacaoItem v-for="t in transacoes" :key="t.id" :transacao="t" />
    </v-card>

    <v-pagination
      v-if="totalPaginas > 1"
      v-model="pagina"
      :length="totalPaginas"
      :total-visible="5"
      class="mt-4"
      aria-label="Páginas do extrato"
      @update:model-value="carregar()"
    />
  </div>
</template>

<script>
import { useContaStore } from '../../stores/conta'
import bancoService from '../../services/bancoService'
import TransacaoItem from '../../components/TransacaoItem.vue'

const POR_PAGINA = 15
const DIA_MS = 86400000

const PERIODOS = [
  { valor: 7, texto: '7 dias' },
  { valor: 30, texto: '30 dias' },
  { valor: 90, texto: '90 dias' },
  { valor: 'personalizado', texto: 'Escolher datas' },
]
// Tipo na tela → tipo e direção na API
const TIPOS = [
  { valor: null, texto: 'Todos os tipos' },
  { valor: 'PIX_ENVIADO', texto: 'Pix enviado', filtro: { tipo: 'PIX', direcao: 'SAIDA' } },
  { valor: 'PIX_RECEBIDO', texto: 'Pix recebido', filtro: { tipo: 'PIX', direcao: 'ENTRADA' } },
  { valor: 'DEPOSITO', texto: 'Depósito', filtro: { tipo: 'DEPOSITO' } },
  { valor: 'SAQUE', texto: 'Saque', filtro: { tipo: 'SAQUE' } },
]
const STATUS = [
  { valor: null, texto: 'Todas as situações' },
  { valor: 'CONCLUIDA', texto: 'Concluída' },
  { valor: 'RETIDA', texto: 'Retida' },
  { valor: 'RECUSADA', texto: 'Recusada' },
  { valor: 'ESTORNADA', texto: 'Estornada' },
]

// Data local (aaaa-mm-dd) do campo type="date"
const diaLocal = (data) => {
  const d = new Date(data.getTime() - data.getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 10)
}
const inicioDoDia = (texto) => new Date(`${texto}T00:00:00`)

export default {
  name: 'ExtratoView',
  components: { TransacaoItem },
  data() {
    const hoje = diaLocal(new Date())
    return {
      PERIODOS,
      TIPOS,
      STATUS,
      hoje,
      busca: '',
      periodo: 30,
      tipo: null,
      status: null,
      de: diaLocal(new Date(Date.now() - 30 * DIA_MS)),
      ate: hoje,
      transacoes: [],
      total: 0,
      pagina: 1,
      totalPaginas: 1,
      carregando: true,
      erro: false,
    }
  },
  computed: {
    conta: () => useContaStore().atual,
    tique: () => useContaStore().tique,
    erroDatas() {
      return this.periodo === 'personalizado' && this.de && this.ate && this.de > this.ate
        ? 'A data inicial precisa ser anterior à final.'
        : ''
    },
    filtrosAtivos() {
      return !!(this.busca?.trim() || this.tipo || this.status || this.periodo !== 30)
    },
    descricaoPeriodo() {
      if (this.periodo !== 'personalizado') return `nos últimos ${this.periodo} dias`
      const f = (t) => inicioDoDia(t).toLocaleDateString('pt-BR')
      return `de ${f(this.de)} a ${f(this.ate)}`
    },
    textoContagem() {
      if (this.carregando) return 'Carregando…'
      if (this.erro) return ''
      const n = this.total
      return `${n} ${n === 1 ? 'movimentação' : 'movimentações'} ${this.descricaoPeriodo}`
    },
  },
  watch: {
    // Atualização em segundo plano feita pelo layout: recarrega a página atual sem piscar a lista
    tique() {
      this.carregar(true)
    },
  },
  created() {
    this.carregar()
  },
  beforeUnmount() {
    clearTimeout(this.pausaBusca)
  },
  methods: {
    intervalo() {
      if (this.periodo === 'personalizado') {
        if (!this.de || !this.ate || this.erroDatas) return null
        // "Até" inclui o dia inteiro
        return { de: inicioDoDia(this.de), ate: new Date(inicioDoDia(this.ate).getTime() + DIA_MS) }
      }
      const ate = new Date(Date.now() + 1000)
      return { de: new Date(ate.getTime() - this.periodo * DIA_MS), ate }
    },
    aplicar() {
      this.pagina = 1
      this.carregar()
    },
    // Espera a pessoa parar de digitar antes de consultar
    buscarComPausa() {
      clearTimeout(this.pausaBusca)
      this.pausaBusca = setTimeout(this.aplicar, 400)
    },
    limpar() {
      Object.assign(this, { busca: '', periodo: 30, tipo: null, status: null })
      this.aplicar()
    },
    async carregar(silencioso = false) {
      if (!this.conta) return
      const intervalo = this.intervalo()
      if (!intervalo) return
      if (!silencioso) this.carregando = true
      this.erro = false
      const tipo = TIPOS.find((t) => t.valor === this.tipo)?.filtro ?? {}
      const params = {
        page: this.pagina - 1,
        size: POR_PAGINA,
        de: intervalo.de.toISOString(),
        ate: intervalo.ate.toISOString(),
        ...tipo,
        status: this.status || undefined,
        busca: this.busca?.trim() || undefined,
      }
      const pedido = (this.ultimoPedido = Symbol('extrato'))
      try {
        const r = await bancoService.extrato(this.conta.id, params)
        if (pedido !== this.ultimoPedido) return // chegou depois de um filtro mais novo
        this.transacoes = r.content
        this.total = r.totalElements
        this.totalPaginas = r.totalPages
      } catch {
        if (!silencioso && pedido === this.ultimoPedido) this.erro = true
      } finally {
        if (pedido === this.ultimoPedido) this.carregando = false
      }
    },
  },
}
</script>

<style scoped>
.filtros { padding: 14px 16px 6px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 12px; }
.linha { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: end; }
.linha > * { min-width: 0; }
.campo-periodo { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 4px; }
.rotulo { font-size: 0.75rem; color: rgb(var(--v-theme-secondary)); }
.rodape-filtros { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px; }
.contagem { margin: 0; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.lista { overflow: hidden; }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.vazio p { margin: 0; }
@media (max-width: 900px) {
  .campo-periodo .v-btn-group { width: 100%; }
  .campo-periodo .v-btn { flex: 1; }
}
@media (max-width: 480px) {
  .linha { grid-template-columns: 1fr; }
  /* 4 botões não cabem numa linha: viram uma grade 2 × 2 */
  .campo-periodo .v-btn-group { display: grid; grid-template-columns: 1fr 1fr; height: auto; }
}
</style>
