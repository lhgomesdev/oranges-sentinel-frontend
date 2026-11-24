<template>
  <v-app :theme="prefs.tema">
    <BarraAcessibilidade :tem-menu="!$route.meta.publica && $route.matched.length > 0" />
    <v-progress-linear v-if="navegando" indeterminate color="primary" height="3" class="carregando-tela" aria-label="Carregando a tela" />
    <!-- div: cada tela tem o seu <main id="conteudo">, e uma página só pode ter um landmark principal -->
    <v-main tag="div">
      <router-view />
    </v-main>
    <AvisosGlobais />
    <AvisoServicos />
  </v-app>
</template>

<script>
import { computed } from 'vue'
import BarraAcessibilidade from './components/BarraAcessibilidade.vue'
import AvisosGlobais from './components/AvisosGlobais.vue'
import AvisoServicos from './components/AvisoServicos.vue'
import { usePreferenciasStore } from './stores/preferencias'
import { useAvisosStore } from './stores/avisos'
import { useServicosStore } from './stores/servicos'

export default {
  name: 'App',
  components: { BarraAcessibilidade, AvisosGlobais, AvisoServicos },
  provide() {
    // Componentes que desenham fora do Vuetify (canvas do simulador) precisam saber o tema atual
    return { temaAtual: computed(() => this.prefs.tema) }
  },
  data() {
    return { navegando: false }
  },
  computed: {
    prefs: () => usePreferenciasStore(),
  },
  created() {
    this.prefs.aplicarFonte()
    // Acorda os três serviços já na abertura do site (o Render gratuito hiberna os parados)
    const servicos = useServicosStore()
    servicos.aquecer()
    this.aoVoltarParaAba = () => document.visibilityState === 'visible' && servicos.reaquecerSeParado()
    document.addEventListener('visibilitychange', this.aoVoltarParaAba)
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
    this.$router.afterEach((para, de) => {
      terminar()
      const titulo = para.meta.titulo
      document.title = titulo ? `${titulo} · OrangeSentinel` : 'OrangeSentinel'
      if (!de.matched.length || para.path === de.path) return
      // Numa SPA o leitor de tela não percebe a troca de página: anuncia o título e leva o foco ao conteúdo,
      // a não ser que a tela nova já tenha posto o foco num campo (autofocus)
      useAvisosStore().anunciar(titulo ? `Página ${titulo}` : 'Página carregada')
      this.$nextTick(() =>
        setTimeout(() => {
          const conteudo = document.getElementById('conteudo')
          if (conteudo && !conteudo.contains(document.activeElement)) conteudo.focus({ preventScroll: true })
        }),
      )
    })
    this.$router.onError(terminar)
  },
  beforeUnmount() {
    document.removeEventListener('visibilitychange', this.aoVoltarParaAba)
  },
}
</script>

<style>
.carregando-tela { position: fixed !important; top: 0; left: 0; right: 0; z-index: 2000; }
</style>
