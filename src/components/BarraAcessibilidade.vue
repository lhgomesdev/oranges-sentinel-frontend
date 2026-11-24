<template>
  <div class="barra-a11y" role="region" aria-label="Acessibilidade">
    <!-- Links de pular: primeiros itens do Tab, aparecem só quando recebem o foco -->
    <nav class="pular" aria-label="Atalhos de navegação">
      <a href="#conteudo" @click.prevent="irPara('conteudo')">Ir para o conteúdo <kbd>Alt+1</kbd></a>
      <a v-if="temMenu" href="#menu" @click.prevent="irPara('menu')">Ir para o menu <kbd>Alt+2</kbd></a>
    </nav>

    <div class="controles">
      <div class="grupo" role="group" aria-label="Tamanho do texto">
        <button type="button" :disabled="!prefs.podeDiminuir" aria-label="Diminuir o texto" title="Diminuir o texto" @click="prefs.mudarFonte(-1)">
          A<span aria-hidden="true">−</span>
        </button>
        <button
          type="button"
          class="tamanho"
          :aria-label="`Tamanho do texto: ${prefs.percentualFonte}%. Restaurar o tamanho padrão`"
          title="Restaurar o tamanho padrão"
          :disabled="prefs.fontePadrao"
          @click="prefs.restaurarFonte()"
        >
          {{ prefs.percentualFonte }}%
        </button>
        <button type="button" :disabled="!prefs.podeAumentar" aria-label="Aumentar o texto" title="Aumentar o texto" @click="prefs.mudarFonte(1)">
          A<span aria-hidden="true">+</span>
        </button>
      </div>
      <span class="divisor" aria-hidden="true" />
      <button type="button" class="alternar" :aria-pressed="prefs.altoContraste" @click="prefs.alternarContraste()">
        <v-icon icon="mdi-contrast-box" size="18" aria-hidden="true" /><span class="texto">Alto contraste</span>
      </button>
      <button type="button" class="alternar" :aria-pressed="prefs.escuro" @click="prefs.alternarEscuro()">
        <v-icon :icon="prefs.escuro ? 'mdi-white-balance-sunny' : 'mdi-weather-night'" size="18" aria-hidden="true" />
        <span class="texto">Modo escuro</span>
      </button>
    </div>
  </div>
</template>

<script>
import { usePreferenciasStore } from '../stores/preferencias'
import { useAvisosStore } from '../stores/avisos'

export default {
  name: 'BarraAcessibilidade',
  props: { temMenu: { type: Boolean, default: false } },
  computed: {
    prefs: () => usePreferenciasStore(),
  },
  watch: {
    'prefs.escala'() {
      useAvisosStore().anunciar(`Tamanho do texto em ${this.prefs.percentualFonte}%`)
    },
    'prefs.tema'(tema) {
      const nomes = { claro: 'Tema claro', escuro: 'Modo escuro', altoContraste: 'Alto contraste' }
      useAvisosStore().anunciar(`${nomes[tema]} ativado`)
    },
  },
  mounted() {
    window.addEventListener('keydown', this.atalho)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.atalho)
  },
  methods: {
    atalho(e) {
      if (!e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === '1') {
        e.preventDefault()
        this.irPara('conteudo')
      } else if (e.key === '2' && this.temMenu) {
        e.preventDefault()
        this.irPara('menu')
      }
    },
    irPara(destino) {
      if (destino === 'menu') {
        // Há dois menus (lateral no computador, barra inferior no celular): vale o que está visível
        const menu = [...document.querySelectorAll('[data-menu]')].find((m) => m.getClientRects().length)
        menu?.querySelector('a, button')?.focus()
        return
      }
      const alvo = document.getElementById('conteudo')
      if (!alvo) return
      if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1')
      alvo.focus()
    },
  },
}
</script>

<style scoped>
.barra-a11y {
  position: sticky; top: 0; z-index: 1500; height: var(--altura-barra-a11y); display: flex; align-items: center;
  justify-content: flex-end; padding: 0 16px; background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-border-color), 0.14); font-size: 0.8125rem;
}
.pular { position: absolute; left: 16px; top: 0; height: 100%; display: flex; align-items: center; gap: 8px; }
.pular a {
  position: absolute; left: -10000px; padding: 6px 12px; border-radius: 8px; font-weight: 700; text-decoration: none;
  background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary)); white-space: nowrap;
}
.pular a:focus { position: static; }
kbd { font: inherit; font-weight: 500; opacity: 0.85; margin-left: 4px; }
.controles { display: flex; align-items: center; gap: 6px; }
.grupo { display: flex; align-items: center; gap: 2px; }
button {
  display: inline-flex; align-items: center; gap: 6px; min-height: 28px; min-width: 32px; padding: 2px 8px;
  border-radius: 8px; border: 1px solid transparent; background: none; color: rgb(var(--v-theme-on-surface));
  font: inherit; font-weight: 700; cursor: pointer; justify-content: center;
}
button:hover:not(:disabled) { background: rgba(var(--v-border-color), 0.08); }
button:disabled { opacity: 0.4; cursor: default; }
.tamanho { font-weight: 500; min-width: 48px; color: rgb(var(--v-theme-secondary)); }
.alternar[aria-pressed='true'] { border-color: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-primary)); }
.divisor { width: 1px; height: 18px; background: rgba(var(--v-border-color), 0.2); margin: 0 4px; }
@media (max-width: 700px) {
  .texto { display: none; }
  .controles { width: 100%; justify-content: flex-end; }
}
</style>
