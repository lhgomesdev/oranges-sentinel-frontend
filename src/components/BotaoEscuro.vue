<template>
  <v-btn
    :icon="escuro ? 'mdi-white-balance-sunny' : 'mdi-weather-night'"
    variant="outlined"
    size="small"
    :aria-label="escuro ? 'Ativar tema claro' : 'Ativar tema escuro'"
    :title="escuro ? 'Tema claro' : 'Tema escuro'"
    @click="alternarEscuro"
  />
</template>

<script>
export default {
  name: 'BotaoEscuro',
  inject: {
    temaAtual: { default: 'claro' },
    alternarEscuro: { default: () => () => {} },
  },
  computed: {
    escuro() {
      // O Vue desembrulha o computed injetado, então `temaAtual` já chega como texto.
      return this.temaAtual === 'escuro'
    },
  },
}
</script>
