<template>
  <div>
    <div class="titulo-linha">
      <div>
        <p class="eyebrow">PIX</p>
        <h2 class="titulo">Minhas chaves</h2>
        <p class="subtitulo">Gerencie as chaves vinculadas à sua conta.</p>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="abrirDialogo">Cadastrar chave</v-btn>
    </div>

    <v-alert v-if="aviso" :type="aviso.tipo" variant="tonal" class="mb-4" rounded="lg" closable @click:close="aviso = null">
      {{ aviso.texto }}
    </v-alert>

    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar suas chaves.</p>
      <p v-else-if="!chaves.length" class="vazio">Você ainda não tem chaves Pix. Cadastre uma para receber transferências.</p>
      <div v-for="c in chaves" :key="c.id" class="chave">
        <span class="icone"><v-icon icon="mdi-key-outline" /></span>
        <div class="dados">
          <small>{{ rotuloChave[c.tipo] ?? c.tipo }}</small>
          <b>{{ c.valor }}</b>
        </div>
        <span class="criada">Criada em {{ dataCurta(c.criadaEm) }}</span>
        <v-btn icon="mdi-content-copy" variant="text" size="small" aria-label="Copiar chave" @click="copiar(c.valor)" />
        <v-btn icon="mdi-trash-can-outline" variant="text" size="small" aria-label="Excluir chave" @click="paraExcluir = c" />
      </div>
    </v-card>

    <div class="info">
      <v-icon icon="mdi-shield-check-outline" color="primary" />
      <div><b>Suas chaves estão seguras</b><p>Nunca pedimos senhas ou códigos para cadastrar uma chave Pix.</p></div>
    </div>

    <v-dialog v-model="dialogo" max-width="420">
      <v-card class="pa-6">
        <h3 class="titulo-dialogo">Cadastrar chave Pix</h3>
        <p class="texto">Escolha o tipo de chave que deseja vincular.</p>
        <v-form @submit.prevent="criar">
          <v-select v-model="novo.tipo" :items="tipos" item-title="texto" item-value="valor" label="Tipo de chave" />
          <v-text-field
            v-if="precisaValor"
            v-model.trim="novo.valor"
            :label="novo.tipo === 'EMAIL' ? 'E-mail' : 'Telefone'"
            :placeholder="novo.tipo === 'EMAIL' ? 'seuemail@exemplo.com' : '+5511999999999'"
            :error-messages="erroValor"
          />
          <p v-else class="texto">
            {{ novo.tipo === 'CPF' ? 'Será usado o CPF do titular da conta.' : 'O sistema gera uma chave aleatória para você.' }}
          </p>
          <v-alert v-if="erroCriar" type="error" variant="tonal" class="mb-3" rounded="lg">{{ erroCriar }}</v-alert>
          <div class="botoes">
            <v-btn variant="text" @click="dialogo = false">Cancelar</v-btn>
            <v-btn color="primary" type="submit" :loading="criando">Cadastrar</v-btn>
          </div>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog :model-value="!!paraExcluir" max-width="400" @update:model-value="paraExcluir = null">
      <v-card class="pa-6">
        <h3 class="titulo-dialogo">Excluir chave?</h3>
        <p class="texto">
          A chave <b>{{ paraExcluir?.valor }}</b> deixa de receber Pix. Você pode cadastrá-la de novo depois.
        </p>
        <div class="botoes">
          <v-btn variant="text" @click="paraExcluir = null">Cancelar</v-btn>
          <v-btn color="primary" :loading="excluindo" @click="excluir">Excluir</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { useContaStore } from '../../stores/conta'
import bancoService from '../../services/bancoService'
import { mensagemDeErro } from '../../services/api'
import { dataCurta, rotuloChave } from '../../utils/formatar'

export default {
  name: 'ChavesView',
  data() {
    return {
      chaves: [],
      carregando: true,
      erro: false,
      aviso: null,
      dialogo: false,
      novo: { tipo: 'CPF', valor: '' },
      erroValor: '',
      erroCriar: '',
      criando: false,
      paraExcluir: null,
      excluindo: false,
      rotuloChave,
      tipos: [
        { valor: 'CPF', texto: 'CPF' },
        { valor: 'EMAIL', texto: 'E-mail' },
        { valor: 'TELEFONE', texto: 'Telefone' },
        { valor: 'ALEATORIA', texto: 'Aleatória' },
      ],
    }
  },
  computed: {
    conta: () => useContaStore().atual,
    precisaValor() {
      return this.novo.tipo === 'EMAIL' || this.novo.tipo === 'TELEFONE'
    },
  },
  created() {
    this.carregar()
  },
  methods: {
    dataCurta,
    async carregar() {
      this.carregando = true
      this.erro = false
      try {
        this.chaves = await bancoService.chaves(this.conta.id)
      } catch {
        this.erro = true
      } finally {
        this.carregando = false
      }
    },
    abrirDialogo() {
      Object.assign(this, { novo: { tipo: 'CPF', valor: '' }, erroValor: '', erroCriar: '', dialogo: true })
    },
    async criar() {
      this.erroCriar = ''
      this.erroValor = this.precisaValor && !this.novo.valor ? 'Informe o valor da chave.' : ''
      if (this.erroValor) return
      this.criando = true
      try {
        const corpo = { tipo: this.novo.tipo, valor: this.precisaValor ? this.novo.valor : null }
        await bancoService.criarChave(this.conta.id, corpo)
        this.dialogo = false
        this.aviso = { tipo: 'success', texto: 'Chave cadastrada.' }
        await this.carregar()
      } catch (e) {
        this.erroCriar = mensagemDeErro(e, 'Não foi possível cadastrar a chave.')
      } finally {
        this.criando = false
      }
    },
    async excluir() {
      this.excluindo = true
      try {
        await bancoService.excluirChave(this.conta.id, this.paraExcluir.id)
        this.paraExcluir = null
        this.aviso = { tipo: 'success', texto: 'Chave excluída.' }
        await this.carregar()
      } catch (e) {
        this.paraExcluir = null
        this.aviso = { tipo: 'error', texto: mensagemDeErro(e, 'Não foi possível excluir a chave.') }
      } finally {
        this.excluindo = false
      }
    },
    async copiar(valor) {
      try {
        await navigator.clipboard.writeText(valor)
        this.aviso = { tipo: 'success', texto: 'Chave copiada.' }
      } catch {
        this.aviso = { tipo: 'warning', texto: 'Não foi possível copiar. Selecione e copie a chave manualmente.' }
      }
    },
  },
}
</script>

<style scoped>
.titulo-linha { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
.lista { overflow: hidden; }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; }
.chave { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-top: 1px solid rgba(var(--v-border-color), 0.14); }
.chave:first-child { border-top: 0; }
.icone { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); flex: none; }
.dados { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 14px; }
.dados small { color: rgb(var(--v-theme-secondary)); }
.dados b { overflow: hidden; text-overflow: ellipsis; }
.criada { font-size: 13px; color: rgb(var(--v-theme-secondary)); white-space: nowrap; }
.info { display: flex; gap: 12px; align-items: flex-start; margin-top: 16px; padding: 16px; border-radius: 16px; background: rgb(var(--v-theme-rose)); font-size: 14px; }
.info p { margin: 2px 0 0; color: rgb(var(--v-theme-secondary)); }
.titulo-dialogo { margin: 0; font-size: 20px; }
.texto { margin: 6px 0 16px; font-size: 14px; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 600px) { .criada { display: none; } }
</style>
