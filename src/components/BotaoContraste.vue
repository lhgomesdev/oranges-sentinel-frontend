<template>
  <v-btn
    class="botao-contraste"
    variant="outlined"
    color="on-surface"
    size="small"
    prepend-icon="mdi-contrast-circle"
    :aria-pressed="ativo"
    @click="$emit('alternar')"
  >
    Preto e branco
  </v-btn>
</template>

<script>
export default {
  name: 'BotaoContraste',
  props: { ativo: { type: Boolean, default: false } },
  emits: ['alternar'],
}
</script>

<style scoped>
.botao-contraste { background: rgb(var(--v-theme-surface)); }
</style>
