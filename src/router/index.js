import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

// Tela inicial de cada perfil após o login.
export const homePorRole = { CLIENTE: '/app', ANALISTA: '/analista', ADMIN: '/analista' }

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'login', component: () => import('../views/auth/LoginView.vue'), meta: { publica: true } },
  { path: '/cadastro', name: 'cadastro', component: () => import('../views/auth/CadastroView.vue'), meta: { publica: true } },
  {
    path: '/app',
    component: () => import('../components/ClienteLayout.vue'),
    meta: { roles: ['CLIENTE'] },
    children: [
      { path: '', name: 'cliente', component: () => import('../views/cliente/HomeView.vue') },
      { path: 'pix', name: 'pix', component: () => import('../views/cliente/PixView.vue') },
      { path: 'chaves', name: 'chaves', component: () => import('../views/cliente/ChavesView.vue') },
      { path: 'extrato', name: 'extrato', component: () => import('../views/cliente/ExtratoView.vue') },
    ],
  },
  { path: '/analista', name: 'analista', component: () => import('../views/PlaceholderView.vue'), meta: { roles: ['ANALISTA', 'ADMIN'] } },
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
