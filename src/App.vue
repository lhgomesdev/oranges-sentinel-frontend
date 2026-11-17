<template>
  <v-app :theme="tema" :class="{ 'tema-preto-branco': tema === 'pretoBranco' }">
    <v-progress-linear v-if="navegando" indeterminate color="primary" height="3" class="carregando-tela" aria-label="Carregando a tela" />
    <v-main>
      <router-view />
    </v-main>
    <div v-if="$route.meta.publica" class="botoes-tema">
      <BotaoEscuro />
      <BotaoContraste :ativo="tema === 'pretoBranco'" @alternar="alternarTema" />
    </div>
  </v-app>
</template>

<script>
import { computed } from 'vue'
import BotaoContraste from './components/BotaoContraste.vue'
import BotaoEscuro from './components/BotaoEscuro.vue'

export default {
  name: 'App',
  components: { BotaoContraste, BotaoEscuro },
  provide() {
    // A área logada tem os botões de tema na própria barra superior.
    return { alternarTema: this.alternarTema, alternarEscuro: this.alternarEscuro, temaAtual: computed(() => this.tema) }
  },
  data() {
    return { tema: this.lerTema(), navegando: false }
  },
  created() {
    // As telas são carregadas sob demanda: sem um sinal visual, o clique parece ignorado enquanto a tela chega.
    // A barra só aparece se a troca passar de 150 ms, para não piscar nas navegações rápidas.
    let espera = null
    const terminar = () => {
      clearTimeout(espera)
      this.navegando = false
    }
    this.$router.beforeEach(() => {
      clearTimeout(espera)
      espera = setTimeout(() => (this.navegando = true), 150)
    })
    this.$router.afterEach(terminar)
    this.$router.onError(terminar)
  },
  methods: {
    lerTema() {
      try {
        const salvo = localStorage.getItem('os.tema')
        if (salvo === 'pretoBranco' || salvo === 'escuro' || salvo === 'claro') return salvo
      } catch {
        /* sem armazenamento: usa a preferência do sistema */
      }
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
    },
    definirTema(tema) {
      this.tema = tema
      try {
        localStorage.setItem('os.tema', tema)
      } catch {
        /* sem armazenamento: o tema vale só nesta sessão */
      }
    },
    // Preto e branco é a opção de acessibilidade; o escuro é o conforto para os olhos.
    alternarTema() {
      this.definirTema(this.tema === 'pretoBranco' ? 'claro' : 'pretoBranco')
    },
    alternarEscuro() {
      this.definirTema(this.tema === 'escuro' ? 'claro' : 'escuro')
    },
  },
}
</script>

<style>
.carregando-tela { position: fixed !important; top: 0; left: 0; right: 0; z-index: 2000; }
.botoes-tema { position: fixed; top: 20px; right: 24px; z-index: 10; display: flex; gap: 8px; align-items: center; }
.botoes-tema > .v-btn { background: rgb(var(--v-theme-surface)); }
@media (max-width: 600px) { .botoes-tema { top: 16px; right: 16px; } }
</style>
