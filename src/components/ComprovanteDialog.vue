<template>
  <v-dialog :model-value="modelValue" max-width="460" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <v-card v-if="transacao" class="comprovante comprovante-imprimivel" :aria-labelledby="idTitulo">
      <div class="topo">
        <LogoMarca />
        <v-btn class="nao-imprimir" icon="mdi-close" variant="text" size="small" aria-label="Fechar comprovante" @click="fechar" />
      </div>

      <p class="eyebrow">COMPROVANTE</p>
      <h2 :id="idTitulo" class="titulo">{{ titulo }}</h2>
      <p class="valor" :class="{ entrada }">{{ sinal }}{{ moeda(transacao.valor) }}</p>
      <v-chip class="chip-status" :color="status.cor" :prepend-icon="status.icone" size="small" variant="tonal" label>{{ status.texto }}</v-chip>

      <p v-if="transacao.motivo && transacao.status !== 'CONCLUIDA'" class="motivo">
        <v-icon icon="mdi-shield-alert-outline" size="18" aria-hidden="true" />
        <span>{{ transacao.motivo }}</span>
      </p>

      <dl class="dados">
        <div><dt>Data e hora</dt><dd>{{ dataCompleta }}</dd></div>
        <div><dt>Tipo</dt><dd>{{ tipo }}</dd></div>
        <div>
          <dt>{{ transacao.tipo === 'SAQUE' ? 'Conta' : 'De' }}</dt>
          <dd>
            <template v-if="transacao.origem">
              <b>{{ transacao.origem.titular }}</b>
              <span>Ag {{ transacao.origem.agencia }} · Conta {{ transacao.origem.numero }}</span>
            </template>
            <template v-else>Depósito em dinheiro</template>
          </dd>
        </div>
        <div>
          <dt>{{ transacao.tipo === 'DEPOSITO' ? 'Conta' : 'Para' }}</dt>
          <dd>
            <template v-if="transacao.destino">
              <b>{{ transacao.destino.titular }}</b>
              <span>Ag {{ transacao.destino.agencia }} · Conta {{ transacao.destino.numero }}</span>
            </template>
            <template v-else>Retirada em espécie</template>
          </dd>
        </div>
        <div v-if="transacao.descricao"><dt>Descrição</dt><dd>{{ transacao.descricao }}</dd></div>
        <div><dt>Código</dt><dd class="codigo">{{ codigo }}</dd></div>
      </dl>

      <p class="rodape">OrangeSentinel · comprovante emitido em {{ emitidoEm }}</p>

      <div class="botoes nao-imprimir">
        <v-btn variant="outlined" prepend-icon="mdi-content-copy" @click="copiarCodigo">Copiar código</v-btn>
        <v-btn color="primary" prepend-icon="mdi-printer-outline" @click="imprimir">Imprimir ou salvar PDF</v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script>
import LogoMarca from './LogoMarca.vue'
import { moeda, statusTransacao, tituloTransacao } from '../utils/formatar'
import { useAvisosStore } from '../stores/avisos'

let sequencia = 0
const TIPOS = { PIX: 'Pix', DEPOSITO: 'Depósito', SAQUE: 'Saque' }

export default {
  name: 'ComprovanteDialog',
  components: { LogoMarca },
  props: {
    modelValue: Boolean,
    transacao: { type: Object, default: null },
  },
  emits: ['update:modelValue'],
  data: () => ({ idTitulo: `comprovante-titulo-${++sequencia}`, emitidoEm: '' }),
  computed: {
    entrada() {
      return this.transacao.direcao === 'ENTRADA'
    },
    titulo() {
      return tituloTransacao(this.transacao)
    },
    tipo() {
      return TIPOS[this.transacao.tipo] ?? this.transacao.tipo
    },
    status() {
      return statusTransacao[this.transacao.status] ?? { texto: this.transacao.status, cor: 'secondary' }
    },
    sinal() {
      if (this.transacao.status === 'RECUSADA') return ''
      return this.entrada ? '+ ' : '− '
    },
    dataCompleta() {
      return new Date(this.transacao.criadaEm).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'medium' })
    },
    // Código legível da transação, para o cliente citar ao falar com o banco
    codigo() {
      const dia = new Date(this.transacao.criadaEm).toISOString().slice(0, 10).replaceAll('-', '')
      return `OS${dia}${String(this.transacao.id).padStart(8, '0')}`
    },
  },
  watch: {
    modelValue(aberto) {
      if (aberto) this.emitidoEm = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    },
  },
  methods: {
    moeda,
    fechar() {
      this.$emit('update:modelValue', false)
    },
    async copiarCodigo() {
      try {
        await navigator.clipboard.writeText(this.codigo)
        useAvisosStore().sucesso('Código do comprovante copiado.')
      } catch {
        useAvisosStore().aviso('Não foi possível copiar. Selecione o código e copie manualmente.')
      }
    },
    // A impressão mostra só o comprovante (regras em styles.css); no diálogo do navegador dá para salvar em PDF
    imprimir() {
      const corpo = document.body
      const terminar = () => corpo.classList.remove('imprimindo-comprovante')
      corpo.classList.add('imprimindo-comprovante')
      window.addEventListener('afterprint', terminar, { once: true })
      window.print()
      setTimeout(terminar, 1000)
    },
  },
}
</script>

<style scoped>
.comprovante { padding: 22px 24px 20px; }
.topo { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.titulo { margin: 2px 0 6px; font-size: 1.25rem; font-weight: 600; }
.valor { margin: 0 0 8px; font-size: 1.875rem; font-weight: 700; letter-spacing: -0.02em; }
.valor.entrada { color: rgb(var(--v-theme-success)); }
.motivo {
  display: flex; gap: 8px; align-items: flex-start; margin: 14px 0 0; padding: 10px 12px; border-radius: 10px;
  background: rgba(var(--v-theme-warning), 0.12); font-size: 0.8125rem;
}
.dados { margin: 18px 0 0; border-top: 1px dashed rgba(var(--v-border-color), 0.3); }
.dados div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px dashed rgba(var(--v-border-color), 0.3); font-size: 0.875rem; }
.dados dt { color: rgb(var(--v-theme-secondary)); flex: none; }
.dados dd { margin: 0; text-align: right; display: flex; flex-direction: column; overflow-wrap: anywhere; }
.dados dd span { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.chip-status { align-self: flex-start; }
.codigo { font-family: ui-monospace, Consolas, monospace; letter-spacing: 0.04em; }
.rodape { margin: 14px 0 0; font-size: 0.75rem; color: rgb(var(--v-theme-secondary)); text-align: center; }
.botoes { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; margin-top: 18px; }
@media print { .nao-imprimir { display: none !important; } }
</style>
