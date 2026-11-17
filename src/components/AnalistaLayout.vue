<template>
  <div class="analista">
    <aside class="lateral">
      <LogoMarca />
      <nav aria-label="Navegação do painel">
        <span class="grupo">VISÃO GERAL</span>
        <router-link v-for="i in itensGerais" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
          <v-icon :icon="i.icone" /><span>{{ i.texto }}</span>
          <span
            v-if="i.to === '/analista/alertas' && alertas.abertos"
            class="contador"
            :aria-label="`${alertas.abertos} alertas abertos`"
          >{{ alertas.abertos > 99 ? '99+' : alertas.abertos }}</span>
        </router-link>
        <template v-if="admin">
          <span class="grupo">ADMINISTRAÇÃO</span>
          <router-link v-for="i in itensAdmin" :key="i.to" :to="i.to" class="item" exact-active-class="ativo">
            <v-icon :icon="i.icone" /><span>{{ i.texto }}</span>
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
          <BotaoEscuro />
          <v-btn
            icon="mdi-contrast-circle"
            variant="outlined"
            size="small"
            aria-label="Alternar modo preto e branco"
            @click="alternarTema"
          />
          <div class="usuario">
            <v-avatar color="primary" size="38">{{ iniciais(auth.usuario?.nome) }}</v-avatar>
            <div>
              <b>{{ auth.usuario?.nome }}</b>
              <small>{{ admin ? 'Administrador' : 'Analista' }}</small>
            </div>
          </div>
        </div>
      </header>
      <main class="conteudo"><router-view /></main>
    </div>
  </div>
</template>

<script>
import LogoMarca from './LogoMarca.vue'
import BotaoEscuro from './BotaoEscuro.vue'
import { useAuthStore } from '../stores/auth'
import { useAlertasStore } from '../stores/alertas'
import { iniciais } from '../utils/formatar'

export default {
  name: 'AnalistaLayout',
  components: { LogoMarca, BotaoEscuro },
  inject: { alternarTema: { default: () => () => {} } },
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
.analista { display: grid; grid-template-columns: 250px 1fr; min-height: 100vh; }
.lateral {
  position: sticky; top: 0; height: 100vh; overflow-y: auto; display: flex; flex-direction: column; gap: 24px;
  padding: 24px 18px; background: rgb(var(--v-theme-surface)); border-right: 1px solid rgba(var(--v-border-color), 0.14);
}
.lateral nav { display: flex; flex-direction: column; gap: 4px; }
.grupo { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; color: rgb(var(--v-theme-secondary)); margin: 14px 0 4px 14px; }
.item { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px; font-weight: 600; font-size: 14px; color: rgb(var(--v-theme-secondary)); text-decoration: none; }
.item:hover { background: rgba(var(--v-border-color), 0.07); }
.item.ativo { background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); }
.contador {
  margin-left: auto; min-width: 22px; padding: 2px 7px; border-radius: 999px; text-align: center;
  background: rgb(var(--v-theme-primary)); color: #fff; font-size: 11px; font-weight: 700; line-height: 16px;
}
.sair { margin-top: auto; justify-content: flex-start; }
.coluna { min-width: 0; }
/* Cabeçalho e conteúdo na mesma coluna centralizada: em telas largas não sobra vão entre os dois */
.topo, .conteudo { width: 100%; max-width: 1440px; margin-inline: auto; }
.topo { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 24px 32px 8px; }
.topo h1 { margin: 4px 0 0; font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
.acoes { display: flex; align-items: center; gap: 14px; }
.usuario { display: flex; align-items: center; gap: 10px; font-size: 14px; }
.usuario div { display: flex; flex-direction: column; }
.usuario small { color: rgb(var(--v-theme-secondary)); }
.conteudo { padding: 16px 32px 48px; }
@media (max-width: 900px) {
  .analista { grid-template-columns: 1fr; }
  .lateral { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 16px; }
  .lateral nav { flex-direction: row; flex-wrap: wrap; }
  .grupo { display: none; }
  .item { padding: 8px 10px; }
  .item span:not(.contador) { display: none; }
  .sair { margin-top: 0; margin-left: auto; }
  .topo, .conteudo { padding-left: 16px; padding-right: 16px; }
  .usuario div { display: none; }
}
</style>
