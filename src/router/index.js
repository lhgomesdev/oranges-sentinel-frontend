import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

// Tela inicial de cada perfil após o login.
export const homePorRole = { CLIENTE: '/app', ANALISTA: '/analista', ADMIN: '/analista' }

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'login', component: () => import('../views/auth/LoginView.vue'), meta: { publica: true, titulo: 'Entrar' } },
  { path: '/cadastro', name: 'cadastro', component: () => import('../views/auth/CadastroView.vue'), meta: { publica: true, titulo: 'Criar conta' } },
  {
    path: '/app',
    component: () => import('../components/ClienteLayout.vue'),
    meta: { roles: ['CLIENTE'] },
    children: [
      { path: '', name: 'cliente', component: () => import('../views/cliente/HomeView.vue'), meta: { titulo: 'Início' } },
      { path: 'pix', name: 'pix', component: () => import('../views/cliente/PixView.vue'), meta: { titulo: 'Enviar Pix' } },
      { path: 'chaves', name: 'chaves', component: () => import('../views/cliente/ChavesView.vue'), meta: { titulo: 'Chaves Pix' } },
      { path: 'extrato', name: 'extrato', component: () => import('../views/cliente/ExtratoView.vue'), meta: { titulo: 'Extrato' } },
    ],
  },
  {
    path: '/analista',
    component: () => import('../components/AnalistaLayout.vue'),
    meta: { roles: ['ANALISTA', 'ADMIN'] },
    children: [
      { path: '', name: 'dashboard', component: () => import('../views/analista/DashboardView.vue'), meta: { titulo: 'Dashboard' } },
      { path: 'ranking', component: () => import('../views/analista/RankingView.vue'), meta: { titulo: 'Ranking de risco' } },
      { path: 'alertas', component: () => import('../views/analista/AlertasView.vue'), meta: { titulo: 'Alertas' } },
      { path: 'ciclos', component: () => import('../views/analista/CiclosView.vue'), meta: { titulo: 'Ciclos de transferências' } },
      { path: 'contas/:id', component: () => import('../views/analista/ContaView.vue'), meta: { titulo: 'Detalhe da conta' } },
      // Analista consulta (somente leitura); admin edita
      { path: 'parametros', component: () => import('../views/analista/ParametrosView.vue'), meta: { titulo: 'Parâmetros do modelo' } },
      { path: 'usuarios', component: () => import('../views/analista/UsuariosView.vue'), meta: { roles: ['ADMIN'], titulo: 'Usuários' } },
      { path: 'simulador', component: () => import('../views/analista/SimuladorView.vue'), meta: { roles: ['ADMIN'], titulo: 'Simulador' } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/login' },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.publica) {
    return auth.autenticado ? (homePorRole[auth.role] ?? '/login') : true
  }
  if (!auth.autenticado) return '/login'
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) return homePorRole[auth.role] ?? '/login'
  return true
})

export default router
