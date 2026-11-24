<template>
  <div>
    <v-alert v-if="erro" type="warning" variant="tonal" class="mb-4" rounded="lg">
      Não foi possível carregar o painel. O motor pode estar iniciando (leva cerca de 3 minutos).
      <template #append><v-btn size="small" variant="text" @click="carregar">Tentar de novo</v-btn></template>
    </v-alert>

    <div class="kpis">
      <v-card v-for="k in kpis" :key="k.texto" variant="outlined" class="kpi">
        <v-icon :icon="k.icone" :color="k.cor" />
        <small>{{ k.texto }}</small>
        <b>{{ k.valor }}</b>
      </v-card>
    </div>

    <v-card variant="outlined" class="banner">
      <v-icon icon="mdi-shield-check-outline" size="32" color="primary" />
      <div class="banner-texto">
        <small>ÚLTIMA ANÁLISE</small>
        <template v-if="execucao">
          <b>{{ dataHora(execucao.fim ?? execucao.inicio) }}</b>
          <p>{{ execucao.contas }} contas · {{ execucao.arestas }} arestas · concluída em {{ duracao(execucao.duracaoMs) }}</p>
        </template>
        <template v-else-if="!carregando">
          <b>Nenhuma análise executada</b>
          <p>Rode a primeira análise para calcular o risco das contas.</p>
        </template>
      </div>
      <v-btn color="primary" :loading="rodando" prepend-icon="mdi-play" @click="rodarAnalise">Rodar análise agora</v-btn>
    </v-card>
    <v-alert v-if="erroAnalise" type="error" variant="tonal" class="mt-3" rounded="lg">{{ erroAnalise }}</v-alert>

    <v-card variant="outlined" class="bloco">
      <div class="bloco-topo">
        <div><h2>Ranking de risco</h2><p>Contas com maior score na última análise.</p></div>
        <v-btn variant="text" color="primary" append-icon="mdi-arrow-right" to="/analista/ranking">Ver ranking completo</v-btn>
      </div>
      <TabelaRanking :contas="ranking" />
    </v-card>

    <v-card variant="outlined" class="bloco">
      <div class="bloco-topo">
        <div><h2>Alertas abertos</h2><p>Aguardando decisão de um analista.</p></div>
        <v-btn variant="text" color="primary" append-icon="mdi-arrow-right" to="/analista/alertas">Ver todos</v-btn>
      </div>
      <p v-if="!alertas.length" class="vazio">Nenhum alerta aberto.</p>
      <router-link v-for="a in alertas" :key="a.id" :to="`/analista/contas/${a.contaId}`" class="alerta">
        <v-avatar size="36" :color="corScore(a.score ?? 0)" variant="tonal" aria-hidden="true">{{ iniciais(a.titular) }}</v-avatar>
        <div class="alerta-texto">
          <b>{{ a.titular ?? `Conta ${a.contaId}` }}</b>
          <small>
            <v-icon :icon="nivelScore(a.score).icone" :color="nivelScore(a.score).cor" size="14" aria-hidden="true" />
            Score {{ a.score ?? '—' }} ({{ nivelScore(a.score).texto.toLowerCase() }}) · {{ a.motivos[0] ?? origemAlerta[a.origem] }}
          </small>
        </div>
        <span>{{ dataHora(a.criadoEm) }}</span>
      </router-link>
    </v-card>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'
import { useAlertasStore } from '../../stores/alertas'
import TabelaRanking from '../../components/TabelaRanking.vue'
import { corScore, nivelScore, dataHora, duracao, iniciais, origemAlerta } from '../../utils/formatar'

export default {
  name: 'DashboardView',
  components: { TabelaRanking },
  data() {
    return { execucao: null, ranking: [], alertas: [], abertos: 0, carregando: true, erro: false, rodando: false, erroAnalise: '', origemAlerta }
  },
  computed: {
    kpis() {
      const e = this.execucao
      return [
        { texto: 'Contas analisadas', valor: e?.contas ?? '—', icone: 'mdi-account-group-outline', cor: 'primary' },
        { texto: 'Suspeitas', valor: e?.suspeitas ?? '—', icone: 'mdi-alert-outline', cor: 'warning' },
        { texto: 'Contas laranja', valor: e?.laranjas ?? '—', icone: 'mdi-shield-alert-outline', cor: 'error' },
        { texto: 'Alertas abertos', valor: this.abertos, icone: 'mdi-bell-outline', cor: 'primary' },
        { texto: 'Ciclos detectados', valor: e?.ciclos ?? '—', icone: 'mdi-sync', cor: 'primary' },
      ]
    },
  },
  created() {
    this.carregar()
  },
  methods: {
    corScore,
    nivelScore,
    dataHora,
    duracao,
    iniciais,
    async carregar() {
      this.carregando = true
      this.erro = false
      try {
        const [exec, rank, alertas] = await Promise.all([
          motorService.analises({ size: 1 }),
          motorService.ranking({ size: 5, minScore: 1 }),
          motorService.alertas({ status: 'ABERTO', size: 5 }),
        ])
        this.execucao = exec.content[0] ?? null
        this.ranking = rank.content
        this.alertas = alertas.content
        this.abertos = alertas.totalElements
      } catch {
        this.erro = true
      } finally {
        this.carregando = false
      }
    },
    async rodarAnalise() {
      this.rodando = true
      this.erroAnalise = ''
      try {
        await motorService.executarAnalise()
        useAlertasStore().atualizar()
        await this.carregar()
      } catch (e) {
        this.erroAnalise = mensagemDeErro(e, 'A análise não pôde ser concluída. Tente de novo em instantes.')
      } finally {
        this.rodando = false
      }
    },
  },
}
</script>

<style scoped>
.kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px; }
.kpi { padding: 16px; display: flex; flex-direction: column; gap: 4px; }
.kpi small { color: rgb(var(--v-theme-secondary)); font-size: 0.8125rem; }
.kpi b { font-size: 1.625rem; font-weight: 700; letter-spacing: -0.02em; }
.banner { display: flex; align-items: center; gap: 16px; padding: 18px 20px; flex-wrap: wrap; }
.banner-texto { flex: 1; min-width: 200px; display: flex; flex-direction: column; }
.banner-texto small { font-size: 0.6875rem; font-weight: 800; letter-spacing: 0.12em; color: rgb(var(--v-theme-secondary)); }
.banner-texto p { margin: 2px 0 0; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.bloco { margin-top: 16px; overflow: hidden; }
.bloco-topo { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px 4px; gap: 12px; }
.bloco-topo h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
.bloco-topo p { margin: 2px 0 0; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.vazio { padding: 24px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; }
.alerta { display: flex; align-items: center; gap: 14px; padding: 12px 20px; border-top: 1px solid rgba(var(--v-border-color), 0.14); color: inherit; text-decoration: none; }
.alerta:hover { background: rgba(var(--v-border-color), 0.07); }
.alerta-texto { flex: 1; display: flex; flex-direction: column; font-size: 0.875rem; min-width: 0; }
.alerta small, .alerta span { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
@media (max-width: 900px) { .kpis { grid-template-columns: repeat(2, 1fr); } }
</style>
