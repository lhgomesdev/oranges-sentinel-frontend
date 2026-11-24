<template>
  <div>
    <div class="filtros">
      <v-select
        v-model="classificacao"
        :items="opcoes"
        item-title="texto"
        item-value="valor"
        label="Classificação"
        density="compact"
        hide-details
        class="filtro"
        @update:model-value="recarregar"
      />
      <span class="total">{{ total }} contas</span>
    </div>

    <v-card variant="outlined" class="cartao">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-if="erro" class="erro">Não foi possível carregar o ranking. Tente de novo em instantes.</p>
      <TabelaRanking v-else :contas="contas" />
    </v-card>

    <v-pagination v-if="paginas > 1" v-model="pagina" :length="paginas" :total-visible="5" class="mt-4" @update:model-value="carregar" />
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import TabelaRanking from '../../components/TabelaRanking.vue'

export default {
  name: 'RankingView',
  components: { TabelaRanking },
  data() {
    return {
      contas: [],
      pagina: 1,
      paginas: 1,
      total: 0,
      classificacao: null,
      carregando: true,
      erro: false,
      opcoes: [
        { valor: null, texto: 'Todas' },
        { valor: 'LARANJA', texto: 'Laranja' },
        { valor: 'SUSPEITA', texto: 'Suspeita' },
        { valor: 'NORMAL', texto: 'Normal' },
      ],
    }
  },
  created() {
    this.carregar()
  },
  methods: {
    recarregar() {
      this.pagina = 1
      this.carregar()
    },
    async carregar() {
      this.carregando = true
      this.erro = false
      try {
        const r = await motorService.ranking({ classificacao: this.classificacao ?? undefined, page: this.pagina - 1, size: 15 })
        this.contas = r.content
        this.paginas = r.totalPages
        this.total = r.totalElements
      } catch {
        this.erro = true
      } finally {
        this.carregando = false
      }
    },
  },
}
</script>

<style scoped>
.filtros { display: flex; align-items: center; gap: 16px; margin-bottom: 12px; }
.filtro { max-width: 220px; }
.total { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.cartao { overflow-x: auto; }
.erro { padding: 28px; text-align: center; margin: 0; color: rgb(var(--v-theme-secondary)); }
</style>
