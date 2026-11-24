<template>
  <v-dialog :model-value="modelValue" max-width="420" @update:model-value="$emit('update:modelValue', $event)">
    <v-card class="pa-6">
      <h2 class="titulo-dialogo">{{ deposito ? 'Depositar' : 'Sacar' }}</h2>
      <p class="texto">
        {{ deposito ? 'Adicione dinheiro à sua conta corrente.' : `Saldo disponível: ${moeda(saldo)}.` }}
      </p>
      <v-form @submit.prevent="enviar">
        <v-text-field
          :model-value="valor"
          label="Valor"
          prefix="R$"
          inputmode="numeric"
          autocomplete="off"
          autofocus
          placeholder="0,00"
          hint="Digite só os números: 15000 vira 150,00"
          :error-messages="erroValor"
          @input="valor = aplicarMascara($event, mascaraMoeda)"
        />
        <v-text-field v-model="descricao" label="Descrição (opcional)" maxlength="140" />
        <v-alert v-if="erro" type="error" variant="tonal" class="mb-3" rounded="lg">{{ erro }}</v-alert>
        <div class="botoes">
          <v-btn variant="text" @click="$emit('update:modelValue', false)">Cancelar</v-btn>
          <v-btn color="primary" type="submit" :loading="enviando">{{ deposito ? 'Depositar' : 'Sacar' }}</v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<script>
import bancoService from '../services/bancoService'
import { mensagemDeErro } from '../services/api'
import { lerValor, moeda } from '../utils/formatar'
import { aplicarMascara, mascaraMoeda } from '../utils/mascaras'
import { useAvisosStore } from '../stores/avisos'

export default {
  name: 'MovimentacaoDialog',
  props: {
    modelValue: Boolean,
    tipo: { type: String, default: 'deposito' },
    contaId: { type: Number, required: true },
    saldo: { type: Number, default: 0 },
  },
  emits: ['update:modelValue', 'concluida'],
  data() {
    return { valor: '', descricao: '', erro: '', erroValor: '', enviando: false }
  },
  computed: {
    deposito() {
      return this.tipo === 'deposito'
    },
  },
  watch: {
    modelValue(aberto) {
      if (aberto) Object.assign(this, { valor: '', descricao: '', erro: '', erroValor: '' })
    },
  },
  methods: {
    moeda,
    aplicarMascara,
    mascaraMoeda,
    async enviar() {
      this.erro = ''
      const v = lerValor(this.valor)
      if (!(v > 0)) this.erroValor = 'Informe um valor maior que zero, por exemplo 150,00.'
      else if (!this.deposito && v > this.saldo) this.erroValor = `Saldo insuficiente. Você tem ${moeda(this.saldo)}.`
      else this.erroValor = ''
      if (this.erroValor) return
      this.enviando = true
      try {
        const dados = { valor: v, descricao: this.descricao || null }
        if (this.deposito) await bancoService.depositar(this.contaId, dados)
        else await bancoService.sacar(this.contaId, dados)
        useAvisosStore().sucesso(`${this.deposito ? 'Depósito' : 'Saque'} de ${moeda(v)} realizado.`)
        this.$emit('concluida')
        this.$emit('update:modelValue', false)
      } catch (e) {
        this.erro = mensagemDeErro(e)
      } finally {
        this.enviando = false
      }
    },
  },
}
</script>

<style scoped>
.titulo-dialogo { margin: 0; font-size: 1.25rem; }
.texto { margin: 6px 0 18px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; }
</style>
