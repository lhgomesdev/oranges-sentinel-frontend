<template>
  <v-app :theme="tema" :class="{ 'tema-preto-branco': tema === 'pretoBranco' }">
    <v-main>
      <router-view />
    </v-main>
    <BotaoContraste :ativo="tema === 'pretoBranco'" @alternar="alternarTema" />
  </v-app>
</template>

<script>
import BotaoContraste from './components/BotaoContraste.vue'

export default {
  name: 'App',
  components: { BotaoContraste },
  data() {
    return { tema: this.lerTema() }
  },
  methods: {
    lerTema() {
      try {
        return localStorage.getItem('os.tema') === 'pretoBranco' ? 'pretoBranco' : 'claro'
      } catch {
        return 'claro'
      }
    },
    alternarTema() {
      this.tema = this.tema === 'claro' ? 'pretoBranco' : 'claro'
      try {
        localStorage.setItem('os.tema', this.tema)
      } catch {
        /* sem armazenamento: o tema vale só nesta sessão */
      }
    },
  },
}
</script>
