<template>
  <!-- A linha inteira abre o comprovante (clique, Enter ou Espaço) -->
  <div
    class="transacao"
    role="button"
    tabindex="0"
    :aria-label="`${titulo}, ${detalhe}, ${sinal} ${valor}, ${status.texto}, ${data}. Ver comprovante`"
    @click="aberto = true"
    @keydown.enter.prevent="aberto = true"
    @keydown.space.prevent="aberto = true"
  >
    <span class="icone" :class="entrada ? 'entrada' : 'saida'" aria-hidden="true">
      <v-icon :icon="entrada ? 'mdi-arrow-down-left' : 'mdi-arrow-up-right'" />
    </span>
    <div class="principal">
      <b>{{ titulo }}</b>
      <span>{{ detalhe }}</span>
    </div>
    <span class="data">{{ data }}</span>
    <div class="valor">
      <b :class="{ positivo: entrada && !estornada }">{{ sinal }} {{ valor }}</b>
      <v-chip :color="status.cor" :prepend-icon="status.icone" size="x-small" variant="tonal" label>{{ status.texto }}</v-chip>
    </div>
    <v-icon class="seta" icon="mdi-chevron-right" size="18" aria-hidden="true" />
    <ComprovanteDialog v-model="aberto" :transacao="transacao" />
  </div>
</template>

<script>
import ComprovanteDialog from './ComprovanteDialog.vue'
import { moeda, dataHora, statusTransacao, tituloTransacao, descricaoTransacao } from '../utils/formatar'

export default {
  name: 'TransacaoItem',
  components: { ComprovanteDialog },
  props: { transacao: { type: Object, required: true } },
  data: () => ({ aberto: false }),
  computed: {
    entrada() {
      return this.transacao.direcao === 'ENTRADA'
    },
    // Estornada: o valor voltou à origem, então não conta como saída definitiva.
    estornada() {
      return this.transacao.status === 'ESTORNADA'
    },
    titulo() {
      return tituloTransacao(this.transacao)
    },
    detalhe() {
      return descricaoTransacao(this.transacao)
    },
    data() {
      return dataHora(this.transacao.criadaEm)
    },
    status() {
      return statusTransacao[this.transacao.status] ?? { texto: this.transacao.status, cor: 'secondary' }
    },
    sinal() {
      return this.transacao.status === 'RECUSADA' ? '' : this.entrada ? '+' : '−'
    },
    valor() {
      return moeda(this.transacao.valor)
    },
  },
}
</script>

<style scoped>
.transacao { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-top: 1px solid rgba(var(--v-border-color), 0.14); }
.transacao:first-child { border-top: 0; }
.transacao { cursor: pointer; }
.transacao:hover { background: rgba(var(--v-border-color), 0.05); }
.transacao:focus-visible { outline-offset: -3px; }
.seta { color: rgb(var(--v-theme-secondary)); flex: none; }
.icone { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none; }
.icone.entrada { background: rgba(var(--v-theme-success), 0.12); color: rgb(var(--v-theme-success)); }
.icone.saida { background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); }
.principal { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 0.875rem; }
.principal span { color: rgb(var(--v-theme-secondary)); font-size: 0.8125rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.data { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); white-space: nowrap; }
.valor { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; min-width: 120px; font-size: 0.875rem; }
.positivo { color: rgb(var(--v-theme-success)); }
@media (max-width: 600px) {
  .data { display: none; }
  .valor { min-width: 0; }
}
</style>
