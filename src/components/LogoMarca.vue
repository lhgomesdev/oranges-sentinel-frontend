<template>
  <div class="logo" :class="{ claro }">
    <span class="logo-icone">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Z" />
        <circle cx="12" cy="11" r="2.5" fill="currentColor" />
      </svg>
    </span>
    <strong>Orange<span>Sentinel</span></strong>
  </div>
</template>

<script>
export default {
  name: 'LogoMarca',
  // `claro`: versão para fundo vermelho (texto e ícone brancos).
  props: { claro: { type: Boolean, default: false } },
}
</script>

<style scoped>
.logo { display: flex; align-items: center; gap: 10px; font-size: 18px; color: rgb(var(--v-theme-on-surface)); }
.logo-icone {
  width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center;
  background: linear-gradient(145deg, #d7193a, #9e1028); color: #fff;
}
.logo strong span { color: rgb(var(--v-theme-primary)); }
.logo.claro { color: #fff; }
.logo.claro strong span { color: #fff; }
.logo.claro .logo-icone { background: #fff; color: #d7193a; }
</style>
