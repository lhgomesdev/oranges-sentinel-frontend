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

    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar suas chaves.</p>
      <p v-else-if="!chaves.length" class="vazio">Você ainda não tem chaves Pix. Cadastre uma para receber transferências.</p>
      <div v-for="c in chaves" :key="c.id" class="chave">
        <span class="icone"><v-icon icon="mdi-key-outline" aria-hidden="true" /></span>
        <div class="dados">
          <small>{{ rotuloChave[c.tipo] ?? c.tipo }}</small>
          <b>{{ c.valor }}</b>
        </div>
        <span class="criada">Criada em {{ dataCurta(c.criadaEm) }}</span>
        <v-btn icon="mdi-content-copy" variant="text" size="small" :aria-label="`Copiar chave ${rotuloChave[c.tipo] ?? c.tipo} ${c.valor}`" @click="copiar(c.valor)" />
        <v-btn icon="mdi-trash-can-outline" variant="text" size="small" :aria-label="`Excluir chave ${rotuloChave[c.tipo] ?? c.tipo} ${c.valor}`" @click="paraExcluir = c" />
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
            v-if="novo.tipo === 'EMAIL'"
            v-model.trim="novo.valor"
            label="E-mail"
            type="email"
            autocomplete="email"
            placeholder="seuemail@exemplo.com"
            :error-messages="erroValor"
          />
          <v-text-field
            v-else-if="novo.tipo === 'TELEFONE'"
            :model-value="novo.valor"
            label="Celular com DDD"
            type="tel"
            inputmode="numeric"
            autocomplete="tel-national"
            placeholder="(11) 98765-4321"
            prefix="+55"
            :error-messages="erroValor"
            @input="novo.valor = aplicarMascara($event, mascaraTelefone)"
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
import { aplicarMascara, mascaraTelefone, somenteDigitos, telefoneParaChave } from '../../utils/mascaras'
import { useAvisosStore } from '../../stores/avisos'

export default {
  name: 'ChavesView',
  data() {
    return {
      chaves: [],
      carregando: true,
      erro: false,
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
    avisos: () => useAvisosStore(),
    precisaValor() {
      return this.novo.tipo === 'EMAIL' || this.novo.tipo === 'TELEFONE'
    },
  },
  watch: {
    // Cada tipo tem um formato: o que foi digitado para um não serve para o outro
    'novo.tipo'() {
      this.novo.valor = ''
      this.erroValor = ''
    },
  },
  created() {
    this.carregar()
  },
  methods: {
    dataCurta,
    aplicarMascara,
    mascaraTelefone,
    validarValor() {
      const v = this.novo.valor
      if (!this.precisaValor) return ''
      if (!v) return this.novo.tipo === 'EMAIL' ? 'Informe o e-mail.' : 'Informe o celular com DDD.'
      if (this.novo.tipo === 'EMAIL' && !/.+@.+\..+/.test(v)) return 'Informe um e-mail válido, como nome@exemplo.com.'
      if (this.novo.tipo === 'TELEFONE' && ![10, 11].includes(somenteDigitos(v).length)) {
        return 'Informe o DDD e o número, como (11) 98765-4321.'
      }
      return ''
    },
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
      this.erroValor = this.validarValor()
      if (this.erroValor) return
      this.criando = true
      try {
        const valor = { EMAIL: this.novo.valor, TELEFONE: telefoneParaChave(this.novo.valor) }[this.novo.tipo] ?? null
        await bancoService.criarChave(this.conta.id, { tipo: this.novo.tipo, valor })
        this.dialogo = false
        this.avisos.sucesso(`Chave ${rotuloChave[this.novo.tipo]} cadastrada.`)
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
        this.avisos.sucesso('Chave excluída. Ela não recebe mais Pix.')
        await this.carregar()
      } catch (e) {
        this.paraExcluir = null
        this.avisos.erro(mensagemDeErro(e, 'Não foi possível excluir a chave.'))
      } finally {
        this.excluindo = false
      }
    },
    async copiar(valor) {
      try {
        await navigator.clipboard.writeText(valor)
        this.avisos.sucesso('Chave copiada para a área de transferência.')
      } catch {
        this.avisos.aviso('Não foi possível copiar. Selecione e copie a chave manualmente.')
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
.dados { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 0.875rem; }
.dados small { color: rgb(var(--v-theme-secondary)); }
.dados b { overflow: hidden; text-overflow: ellipsis; }
.criada { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); white-space: nowrap; }
.info { display: flex; gap: 12px; align-items: flex-start; margin-top: 16px; padding: 16px; border-radius: 16px; background: rgb(var(--v-theme-rose)); font-size: 0.875rem; }
.info p { margin: 2px 0 0; color: rgb(var(--v-theme-secondary)); }
.titulo-dialogo { margin: 0; font-size: 1.25rem; }
.texto { margin: 6px 0 16px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 600px) { .criada { display: none; } }
</style>
