<template>
  <!-- Só aparece se acordar os serviços demorar (localmente eles respondem na hora e o aviso nem pisca) -->
  <div class="aviso-servicos" role="status">
    <transition name="surgir">
      <div v-if="mostrar" class="cartao" :class="{ falha: falhou }">
        <template v-if="falhou">
          <v-icon icon="mdi-cloud-alert-outline" size="22" aria-hidden="true" />
          <div class="texto">
            <b>Alguns serviços não responderam</b>
            <span>Sem resposta: {{ servicos.falhos.join(', ') }}. Algumas telas podem falhar.</span>
          </div>
          <v-btn size="small" variant="outlined" @click="servicos.aquecer()">Tentar de novo</v-btn>
        </template>
        <template v-else>
          <v-progress-circular indeterminate size="20" width="2" color="primary" aria-hidden="true" />
          <div class="texto">
            <b>Conectando aos serviços… {{ servicos.prontos }} de {{ servicos.total }}</b>
            <span>Depois de um tempo parado, o servidor leva até 1 minuto para acordar.</span>
          </div>
        </template>
      </div>
    </transition>
  </div>
</template>

<script>
import { useServicosStore } from '../stores/servicos'

const ATRASO_PARA_MOSTRAR_MS = 1500

export default {
  name: 'AvisoServicos',
  data: () => ({ demorou: false }),
  computed: {
    servicos: () => useServicosStore(),
    falhou() {
      return !this.servicos.acordando && this.servicos.falhos.length > 0
    },
    mostrar() {
      return this.falhou || (this.servicos.acordando && this.demorou)
    },
  },
  watch: {
    'servicos.acordando': {
      immediate: true,
      handler(acordando) {
        clearTimeout(this.relogio)
        this.demorou = false
        if (acordando) this.relogio = setTimeout(() => (this.demorou = true), ATRASO_PARA_MOSTRAR_MS)
      },
    },
  },
  beforeUnmount() {
    clearTimeout(this.relogio)
  },
}
</script>

<style scoped>
.aviso-servicos { position: fixed; left: 50%; transform: translateX(-50%); bottom: 16px; width: max-content; z-index: 2400; max-width: min(460px, calc(100vw - 32px)); }
.cartao {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px;
  background: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface));
  border: 1px solid rgba(var(--v-border-color), 0.2); box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
}
.cartao.falha { border-color: rgb(var(--v-theme-warning)); }
.cartao.falha .v-icon { color: rgb(var(--v-theme-warning)); }
.texto { display: flex; flex-direction: column; gap: 2px; font-size: 0.8125rem; flex: 1; min-width: 0; }
.texto b { font-size: 0.875rem; }
.texto span { color: rgb(var(--v-theme-secondary)); }
.surgir-enter-active, .surgir-leave-active { transition: opacity 0.2s, transform 0.2s; }
.surgir-enter-from, .surgir-leave-to { opacity: 0; transform: translateY(8px); }
@media (max-width: 900px) { .aviso-servicos { bottom: 84px; } }
</style>
