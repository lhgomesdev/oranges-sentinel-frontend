<template>
  <div class="cliente">
    <aside class="lateral">
      <LogoMarca />
      <nav aria-label="Navegação principal">
        <router-link v-for="i in itens" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
          <v-icon :icon="i.icone" />
          <span>{{ i.texto }}</span>
        </router-link>
      </nav>
      <v-btn class="sair" variant="text" prepend-icon="mdi-logout" @click="sair">Sair</v-btn>
    </aside>

    <div class="coluna">
      <header class="topo">
        <div>
          <p class="eyebrow">{{ saudacao }}</p>
          <h1>Olá, {{ auth.primeiroNome }}</h1>
        </div>
        <div class="acoes">
          <BotaoEscuro />
          <v-btn
            icon="mdi-contrast-circle"
            variant="outlined"
            size="small"
            aria-label="Alternar modo preto e branco"
            @click="alternarTema"
          />
          <!-- No celular o menu lateral some: o Sair fica aqui no topo -->
          <v-btn class="sair-movel" icon="mdi-logout" variant="outlined" size="small" aria-label="Sair" @click="sair" />
          <v-avatar color="primary" size="40">{{ iniciais(auth.usuario?.nome) }}</v-avatar>
        </div>
      </header>

      <main class="conteudo">
        <v-alert v-if="conta.erro" type="warning" variant="tonal" class="mb-4" rounded="lg">
          Não foi possível carregar sua conta. O banco pode estar iniciando (leva cerca de 3 minutos).
          <template #append><v-btn size="small" variant="text" @click="conta.carregar()">Tentar de novo</v-btn></template>
        </v-alert>

        <v-progress-linear v-if="!conta.carregada" indeterminate color="primary" rounded />

        <v-card v-else-if="!conta.atual && !conta.erro" class="vazio" variant="outlined">
          <v-icon icon="mdi-bank-outline" size="40" color="primary" />
          <h2>Você ainda não tem uma conta</h2>
          <p>Seu cadastro foi concluído, mas a conta corrente não foi aberta. Abra agora para começar.</p>
          <v-btn color="primary" :loading="abrindo" @click="abrirConta">Abrir conta corrente</v-btn>
          <v-alert v-if="erroAbrir" type="error" variant="tonal" class="mt-4" rounded="lg">{{ erroAbrir }}</v-alert>
        </v-card>

        <router-view v-else-if="conta.atual" />
      </main>
    </div>

    <nav class="movel" aria-label="Navegação principal">
      <router-link v-for="i in itens" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
        <v-icon :icon="i.icone" />
        <span>{{ i.texto }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script>
import LogoMarca from './LogoMarca.vue'
import BotaoEscuro from './BotaoEscuro.vue'
import { useAuthStore } from '../stores/auth'
import { useContaStore } from '../stores/conta'
import { iniciais } from '../utils/formatar'
import { mensagemDeErro } from '../services/api'

const INTERVALO_ATUALIZACAO_MS = 10000

export default {
  name: 'ClienteLayout',
  components: { LogoMarca, BotaoEscuro },
  inject: { alternarTema: { default: () => () => {} } },
  data() {
    return {
      abrindo: false,
      erroAbrir: '',
      itens: [
        { to: '/app', texto: 'Início', icone: 'mdi-home-outline' },
        { to: '/app/pix', texto: 'Pix', icone: 'mdi-swap-horizontal' },
        { to: '/app/chaves', texto: 'Chaves Pix', icone: 'mdi-key-outline' },
        { to: '/app/extrato', texto: 'Extrato', icone: 'mdi-chart-box-outline' },
      ],
    }
  },
  computed: {
    auth: () => useAuthStore(),
    conta: () => useContaStore(),
    saudacao() {
      const h = new Date().getHours()
      return h < 12 ? 'BOM DIA' : h < 18 ? 'BOA TARDE' : 'BOA NOITE'
    },
  },
  created() {
    if (!this.conta.carregada) this.conta.carregar()
  },
  mounted() {
    // Quase tempo real por consulta periódica: saldo e extrato acompanham Pix recebidos e decisões da equipe
    // antifraude. Pausa com a aba escondida e atualiza na hora quando o cliente volta para ela.
    this.timer = setInterval(this.sincronizarSeVisivel, INTERVALO_ATUALIZACAO_MS)
    document.addEventListener('visibilitychange', this.sincronizarSeVisivel)
    window.addEventListener('focus', this.sincronizarSeVisivel)
  },
  beforeUnmount() {
    clearInterval(this.timer)
    document.removeEventListener('visibilitychange', this.sincronizarSeVisivel)
    window.removeEventListener('focus', this.sincronizarSeVisivel)
  },
  methods: {
    sincronizarSeVisivel() {
      if (document.visibilityState === 'visible' && this.auth.autenticado) this.conta.sincronizar()
    },
    iniciais,
    sair() {
      this.auth.sair()
      this.conta.limpar()
      this.$router.push('/login')
    },
    async abrirConta() {
      this.abrindo = true
      this.erroAbrir = ''
      try {
        await this.conta.abrir()
      } catch (e) {
        this.erroAbrir = mensagemDeErro(e, 'Não foi possível abrir a conta agora. Tente de novo em instantes.')
      } finally {
        this.abrindo = false
      }
    },
  },
}
</script>

<style scoped>
.cliente { display: grid; grid-template-columns: 250px 1fr; min-height: 100vh; }
.lateral {
  position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; gap: 28px;
  padding: 24px 18px; background: rgb(var(--v-theme-surface)); border-right: 1px solid rgba(var(--v-border-color), 0.14);
}
.lateral nav { display: flex; flex-direction: column; gap: 4px; }
.item {
  display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px; font-weight: 600;
  font-size: 14px; color: rgb(var(--v-theme-secondary)); text-decoration: none;
}
.item:hover { background: rgba(var(--v-border-color), 0.07); }
.item.ativo { background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); }
.sair { margin-top: auto; justify-content: flex-start; }
.sair-movel { display: none; }
.coluna { min-width: 0; }
/* Cabeçalho e conteúdo na mesma coluna centralizada: em telas largas não sobra vão entre os dois */
.topo, .conteudo { width: 100%; max-width: 1200px; margin-inline: auto; }
.topo { display: flex; justify-content: space-between; align-items: center; padding: 24px 32px 8px; }
.topo h1 { margin: 4px 0 0; font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
.acoes { display: flex; gap: 10px; align-items: center; }
.conteudo { padding: 16px 32px 48px; }
.vazio { padding: 40px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.vazio h2 { margin: 6px 0 0; font-size: 20px; }
.vazio p { margin: 0 0 12px; color: rgb(var(--v-theme-secondary)); max-width: 420px; }
.movel { display: none; }
@media (max-width: 900px) {
  .cliente { grid-template-columns: 1fr; }
  .lateral { display: none; }
  .sair-movel { display: inline-flex; }
  .topo { padding: 18px 16px 4px; }
  .conteudo { padding: 12px 16px 96px; }
  .movel {
    display: grid; grid-template-columns: repeat(4, 1fr); position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
    background: rgb(var(--v-theme-surface)); border-top: 1px solid rgba(var(--v-border-color), 0.14); padding: 6px 4px;
  }
  .movel .item { flex-direction: column; gap: 2px; font-size: 11px; padding: 8px 4px; text-align: center; }
}
</style>
