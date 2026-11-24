<template>
  <!-- Regiões fixas lidas pelos leitores de tela; existem desde o início para os anúncios funcionarem -->
  <div class="somente-leitor" aria-live="polite" aria-atomic="true">{{ avisos.anuncio }}</div>
  <div class="somente-leitor" aria-live="assertive" aria-atomic="true">{{ avisos.anuncioUrgente }}</div>

  <section class="toasts" aria-label="Notificações">
    <TransitionGroup name="toast">
      <div
        v-for="t in avisos.toasts"
        :key="t.id"
        class="toast"
        :class="t.tipo"
        @mouseenter="pausar(t)"
        @mouseleave="retomar(t)"
        @focusin="pausar(t)"
        @focusout="retomar(t)"
      >
        <v-icon :icon="ICONES[t.tipo]" class="toast-icone" aria-hidden="true" />
        <p>{{ t.texto }}</p>
        <v-btn icon="mdi-close" variant="text" size="x-small" aria-label="Fechar notificação" @click="avisos.fechar(t.id)" />
      </div>
    </TransitionGroup>
  </section>
</template>

<script>
import { useAvisosStore } from '../stores/avisos'

const ICONES = {
  sucesso: 'mdi-check-circle-outline',
  info: 'mdi-information-outline',
  aviso: 'mdi-alert-outline',
  erro: 'mdi-alert-circle-outline',
}

export default {
  name: 'AvisosGlobais',
  data: () => ({ ICONES }),
  computed: {
    avisos: () => useAvisosStore(),
  },
  watch: {
    // Cada toast novo ganha seu cronômetro; pausa com o mouse ou o foco em cima (dá tempo de ler)
    'avisos.toasts': {
      handler(lista) {
        for (const t of lista) if (!this.timers.has(t.id)) this.agendar(t, t.duracao)
        for (const id of [...this.timers.keys()]) if (!lista.some((t) => t.id === id)) this.cancelar(id)
      },
      deep: true,
    },
  },
  created() {
    this.timers = new Map()
  },
  beforeUnmount() {
    for (const id of this.timers.keys()) this.cancelar(id)
  },
  methods: {
    agendar(t, restante) {
      this.timers.set(t.id, { fim: Date.now() + restante, restante, timer: setTimeout(() => this.avisos.fechar(t.id), restante) })
    },
    cancelar(id) {
      clearTimeout(this.timers.get(id)?.timer)
      this.timers.delete(id)
    },
    pausar(t) {
      const r = this.timers.get(t.id)
      if (!r || r.pausado) return
      clearTimeout(r.timer)
      r.restante = Math.max(1500, r.fim - Date.now())
      r.pausado = true
    },
    retomar(t) {
      const r = this.timers.get(t.id)
      if (!r?.pausado) return
      this.agendar(t, r.restante)
    },
  },
}
</script>

<style scoped>
.toasts {
  position: fixed; z-index: 3000; right: 20px; bottom: 20px; display: flex; flex-direction: column; gap: 10px;
  width: min(380px, calc(100vw - 32px)); pointer-events: none;
}
.toast {
  pointer-events: auto; display: flex; align-items: flex-start; gap: 10px; padding: 12px 10px 12px 14px;
  border-radius: 12px; background: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface));
  border: 1px solid rgba(var(--v-border-color), 0.16); border-left: 4px solid currentColor;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.16);
}
.toast p { flex: 1; margin: 2px 0 0; font-size: 0.875rem; line-height: 1.45; color: rgb(var(--v-theme-on-surface)); }
.toast.sucesso { border-left-color: rgb(var(--v-theme-success)); }
.toast.info { border-left-color: rgb(var(--v-theme-info)); }
.toast.aviso { border-left-color: rgb(var(--v-theme-warning)); }
.toast.erro { border-left-color: rgb(var(--v-theme-error)); }
.sucesso .toast-icone { color: rgb(var(--v-theme-success)); }
.info .toast-icone { color: rgb(var(--v-theme-info)); }
.aviso .toast-icone { color: rgb(var(--v-theme-warning)); }
.erro .toast-icone { color: rgb(var(--v-theme-error)); }
.toast-enter-active, .toast-leave-active { transition: all 0.2s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(8px); }
@media (prefers-reduced-motion: reduce) { .toast-enter-active, .toast-leave-active { transition: none; } }
/* No celular a área do cliente tem a barra de navegação fixa embaixo */
@media (max-width: 900px) { .toasts { right: 16px; bottom: 84px; } }
</style>
