<template>
  <v-btn
    class="botao-contraste"
    variant="outlined"
    color="on-surface"
    size="small"
    icon="mdi-contrast-circle"
    title="Modo preto e branco"
    aria-label="Alternar modo preto e branco"
    :aria-pressed="ativo"
    @click="$emit('alternar')"
  />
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
