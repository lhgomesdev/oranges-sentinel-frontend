<template>
  <div class="analista">
    <aside class="lateral">
      <LogoMarca />
      <nav id="menu" aria-label="Navegação do painel" data-menu>
        <span class="grupo" aria-hidden="true">VISÃO GERAL</span>
        <router-link v-for="i in itensGerais" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
          <v-icon :icon="i.icone" aria-hidden="true" /><span class="rotulo-item">{{ i.texto }}</span>
          <template v-if="i.to === '/analista/alertas' && alertas.abertos">
            <span class="contador" aria-hidden="true">{{ alertas.abertos > 99 ? '99+' : alertas.abertos }}</span>
            <span class="somente-leitor">, {{ alertas.abertos }} abertos</span>
          </template>
        </router-link>
        <template v-if="admin">
          <span class="grupo" aria-hidden="true">ADMINISTRAÇÃO</span>
          <router-link v-for="i in itensAdmin" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
            <v-icon :icon="i.icone" aria-hidden="true" /><span class="rotulo-item">{{ i.texto }}</span>
          </router-link>
        </template>
      </nav>
      <v-btn class="sair" variant="text" prepend-icon="mdi-logout" @click="sair">Sair</v-btn>
    </aside>

    <div class="coluna">
      <header class="topo">
        <div>
          <p class="eyebrow">MONITORAMENTO ANTIFRAUDE</p>
          <h1>{{ $route.meta.titulo ?? 'Painel' }}</h1>
        </div>
        <div class="acoes">
          <div class="usuario">
            <v-avatar color="primary" size="38" aria-hidden="true">{{ iniciais(auth.usuario?.nome) }}</v-avatar>
            <div>
              <b>{{ auth.usuario?.nome }}</b>
              <small>{{ admin ? 'Administrador' : 'Analista' }}</small>
            </div>
          </div>
        </div>
      </header>
      <main id="conteudo" class="conteudo" tabindex="-1"><router-view /></main>
    </div>
  </div>
</template>

<script>
import LogoMarca from './LogoMarca.vue'
import { useAuthStore } from '../stores/auth'
import { useAlertasStore } from '../stores/alertas'
import { iniciais } from '../utils/formatar'

export default {
  name: 'AnalistaLayout',
  components: { LogoMarca },
  data() {
    return {
      itensGerais: [
        { to: '/analista', texto: 'Dashboard', icone: 'mdi-view-dashboard-outline' },
        { to: '/analista/ranking', texto: 'Ranking de risco', icone: 'mdi-chart-bar' },
        { to: '/analista/alertas', texto: 'Alertas', icone: 'mdi-alert-outline' },
        { to: '/analista/ciclos', texto: 'Ciclos', icone: 'mdi-sync' },
        { to: '/analista/parametros', texto: 'Parâmetros do modelo', icone: 'mdi-tune' },
      ],
      itensAdmin: [
        { to: '/analista/usuarios', texto: 'Usuários', icone: 'mdi-account-multiple-outline' },
        { to: '/analista/simulador', texto: 'Simulador', icone: 'mdi-flask-outline' },
      ],
    }
  },
  computed: {
    auth: () => useAuthStore(),
    alertas: () => useAlertasStore(),
    admin() {
      return this.auth.role === 'ADMIN'
    },
  },
  watch: {
    // Recontar a cada troca de tela é barato (uma consulta de 1 item) e mantém o número em dia
    '$route.path': {
      handler() {
        this.alertas.atualizar()
      },
      immediate: true,
    },
  },
  methods: {
    iniciais,
    sair() {
      this.auth.sair()
      this.$router.push('/login')
    },
  },
}
</script>

<style scoped>
.analista { display: grid; grid-template-columns: 250px 1fr; min-height: calc(100vh - var(--altura-barra-a11y)); }
/* Fica abaixo da barra de acessibilidade, que também é fixa no topo */
.lateral {
  position: sticky; top: var(--altura-barra-a11y); height: calc(100vh - var(--altura-barra-a11y)); overflow-y: auto;
  display: flex; flex-direction: column; gap: 24px;
  padding: 24px 18px; background: rgb(var(--v-theme-surface)); border-right: 1px solid rgba(var(--v-border-color), 0.14);
}
.lateral nav { display: flex; flex-direction: column; gap: 4px; }
.grupo { font-size: 0.6875rem; font-weight: 800; letter-spacing: 0.12em; color: rgb(var(--v-theme-secondary)); margin: 14px 0 4px 14px; }
.item { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px; font-weight: 600; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); text-decoration: none; }
.item:hover { background: rgba(var(--v-border-color), 0.07); }
.item.ativo { background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); }
.contador {
  margin-left: auto; min-width: 22px; padding: 2px 7px; border-radius: 999px; text-align: center;
  background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary)); font-size: 0.6875rem; font-weight: 700; line-height: 1.45;
}
.sair { margin-top: auto; justify-content: flex-start; }
.coluna { min-width: 0; }
/* Cabeçalho e conteúdo na mesma coluna centralizada: em telas largas não sobra vão entre os dois */
.topo, .conteudo { width: 100%; max-width: 1440px; margin-inline: auto; }
.topo { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 24px 32px 8px; }
.topo h1 { margin: 4px 0 0; font-size: 1.625rem; font-weight: 600; letter-spacing: -0.02em; }
.acoes { display: flex; align-items: center; gap: 14px; }
.usuario { display: flex; align-items: center; gap: 10px; font-size: 0.875rem; }
.usuario div { display: flex; flex-direction: column; }
.usuario small { color: rgb(var(--v-theme-secondary)); }
.conteudo { padding: 16px 32px 48px; }
@media (max-width: 900px) {
  .analista { grid-template-columns: 1fr; }
  .lateral { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 16px; }
  .lateral nav { flex-direction: row; flex-wrap: wrap; }
  .grupo { display: none; }
  .item { padding: 8px 10px; }
  /* Só o ícone aparece, mas o nome continua para leitores de tela (senão o link fica sem nome) */
  .rotulo-item { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .sair { margin-top: 0; margin-left: auto; }
  .topo, .conteudo { padding-left: 16px; padding-right: 16px; }
  .usuario div { display: none; }
}
</style>
