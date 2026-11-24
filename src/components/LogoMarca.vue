<template>
  <div class="logo" :class="{ claro }">
    <span class="logo-icone">
      <img :src="simbolo" width="30" height="30" alt="" />
    </span>
    <strong>Orange<span>Sentinel</span></strong>
  </div>
</template>

<script>
import simbolo from '../assets/logo-simbolo.svg'

export default {
  name: 'LogoMarca',
  // `claro`: versão para fundo vermelho (texto branco).
  props: { claro: { type: Boolean, default: false } },
  data: () => ({ simbolo }),
}
</script>

<style scoped>
.logo { display: flex; align-items: center; gap: 10px; font-size: 1.125rem; color: rgb(var(--v-theme-on-surface)); }
/* O símbolo tem cores próprias (rede cinza, conta laranja): fica sempre sobre um fundo branco, em qualquer tema */
.logo-icone {
  width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; flex-shrink: 0;
  background: #fff; box-shadow: 0 0 0 1px rgba(var(--v-border-color), 0.12);
}
.logo strong span { color: rgb(var(--v-theme-primary)); }
.logo.claro { color: #fff; }
.logo.claro strong span { color: #fff; }
.logo.claro .logo-icone { box-shadow: none; }
</style>
