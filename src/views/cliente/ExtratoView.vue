<template>
  <div>
    <p class="eyebrow">MOVIMENTAÇÕES</p>
    <h2 class="titulo">Extrato</h2>
    <p class="subtitulo">Últimos 30 dias da conta {{ conta.numero }}.</p>

    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar o extrato. Tente de novo em instantes.</p>
      <p v-else-if="!transacoes.length" class="vazio">Nenhuma movimentação nos últimos 30 dias.</p>
      <TransacaoItem v-for="t in transacoes" :key="t.id" :transacao="t" />
    </v-card>

    <v-pagination
      v-if="totalPaginas > 1"
      v-model="pagina"
      :length="totalPaginas"
      :total-visible="5"
      class="mt-4"
      @update:model-value="carregar"
    />
  </div>
</template>

<script>
import { useContaStore } from '../../stores/conta'
import bancoService from '../../services/bancoService'
import TransacaoItem from '../../components/TransacaoItem.vue'

const POR_PAGINA = 15

export default {
  name: 'ExtratoView',
  components: { TransacaoItem },
  data() {
    return { transacoes: [], pagina: 1, totalPaginas: 1, carregando: true, erro: false }
  },
  computed: {
    conta: () => useContaStore().atual,
    tique: () => useContaStore().tique,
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
  methods: {
    async carregar(silencioso = false) {
      if (!this.conta) return
      if (!silencioso) this.carregando = true
      this.erro = false
      try {
        const r = await bancoService.extrato(this.conta.id, { page: this.pagina - 1, size: POR_PAGINA })
        this.transacoes = r.content
        this.totalPaginas = r.totalPages
      } catch {
        if (!silencioso) this.erro = true
      } finally {
        this.carregando = false
      }
    },
  },
}
</script>

<style scoped>
.lista { overflow: hidden; }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; }
</style>
