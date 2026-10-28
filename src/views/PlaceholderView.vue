<template>
  <v-container class="py-16 text-center">
    <h1>Olá, {{ auth.primeiroNome }}</h1>
    <p class="text-secondary mb-6">Perfil: {{ auth.role }}. Esta área ainda será construída.</p>
    <v-btn color="primary" @click="sair">Sair</v-btn>
  </v-container>
</template>

<script>
import { useAuthStore } from '../stores/auth'

export default {
  name: 'PlaceholderView',
  computed: {
    auth: () => useAuthStore(),
  },
  methods: {
    sair() {
      this.auth.sair()
      this.$router.push('/login')
    },
  },
}
</script>
