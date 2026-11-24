<template>
  <div>
    <p class="subtitulo">Ciclos de transferências detectados na última análise, um indício clássico de lavagem de dinheiro.</p>
    <v-progress-linear v-if="carregando" indeterminate color="primary" />
    <v-alert v-else-if="erro" type="warning" variant="tonal" rounded="lg">
      Não foi possível carregar os ciclos. Os ciclos ficam só na memória do motor e somem se ele reiniciar; rode uma nova análise.
    </v-alert>
    <p v-else-if="!ciclos.length" class="vazio">Nenhum ciclo na última análise.</p>

    <v-card v-for="(c, i) in ciclos" :key="i" variant="outlined" class="ciclo">
      <div class="topo">
        <b>Ciclo de {{ c.comprimento }} contas</b>
        <span>{{ moeda(c.valorCirculado) }} circulados · {{ dataHora(c.inicio) }} a {{ dataHora(c.fim) }}</span>
      </div>
      <div class="contas">
        <template v-for="(conta, n) in c.contas" :key="conta.contaId">
          <router-link :to="`/analista/contas/${conta.contaId}`" class="conta">
            <b>{{ conta.titular }}</b>
            <small>Conta {{ conta.numero }} · score {{ conta.score ?? '—' }}</small>
          </router-link>
          <v-icon :icon="n === c.contas.length - 1 ? 'mdi-keyboard-return' : 'mdi-arrow-right'" color="secondary" />
        </template>
      </div>
    </v-card>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { dataHora, moeda } from '../../utils/formatar'

export default {
  name: 'CiclosView',
  data() {
    return { ciclos: [], carregando: true, erro: false }
  },
  async created() {
    try {
      this.ciclos = await motorService.ciclos()
    } catch {
      this.erro = true
    } finally {
      this.carregando = false
    }
  },
  methods: { dataHora, moeda },
}
</script>

<style scoped>
.subtitulo { margin: 0 0 16px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); }
.ciclo { padding: 16px 20px; margin-bottom: 12px; }
.topo { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 0.875rem; }
.topo span { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.contas { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
.conta { display: flex; flex-direction: column; padding: 8px 12px; border-radius: 12px; background: rgb(var(--v-theme-rose)); color: inherit; text-decoration: none; font-size: 0.875rem; }
.conta small { color: rgb(var(--v-theme-secondary)); }
</style>
