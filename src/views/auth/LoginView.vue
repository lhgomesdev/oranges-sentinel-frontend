<template>
  <AuthLayout>
    <p class="eyebrow">BEM-VINDO DE VOLTA</p>
    <h1 class="titulo">Acesse sua conta</h1>
    <p class="subtitulo">Entre com seus dados para continuar.</p>

    <v-alert v-if="erro" type="error" variant="tonal" density="compact" class="mb-4">{{ erro }}</v-alert>

    <v-form @submit.prevent="entrar">
      <label class="rotulo" for="email">E-mail</label>
      <v-text-field id="email" v-model="email" type="email" placeholder="seuemail@exemplo.com" autocomplete="username" :rules="[obrigatorio]" />

      <label class="rotulo" for="senha">Senha</label>
      <v-text-field
        id="senha"
        v-model="senha"
        :type="verSenha ? 'text' : 'password'"
        placeholder="Digite sua senha"
        autocomplete="current-password"
        :append-inner-icon="verSenha ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
        :rules="[obrigatorio]"
        @click:append-inner="verSenha = !verSenha"
      />

      <v-btn type="submit" color="primary" size="x-large" block :loading="carregando" append-icon="mdi-arrow-right">
        Entrar
      </v-btn>
    </v-form>

    <v-divider class="my-6" />
    <p class="troca">Ainda não é cliente? <router-link to="/cadastro">Criar conta</router-link></p>
  </AuthLayout>
</template>

<script>
import AuthLayout from '../../components/AuthLayout.vue'
import { useAuthStore } from '../../stores/auth'
import { mensagemDeErro } from '../../services/api'
import { homePorRole } from '../../router'

export default {
  name: 'LoginView',
  components: { AuthLayout },
  data() {
    return { email: '', senha: '', verSenha: false, carregando: false, erro: '' }
  },
  methods: {
    obrigatorio: (v) => !!v || 'Campo obrigatório',
    async entrar() {
      if (!this.email || !this.senha) return
      this.carregando = true
      this.erro = ''
      try {
        const auth = useAuthStore()
        await auth.login({ email: this.email, senha: this.senha })
        this.$router.push(homePorRole[auth.role] ?? '/login')
      } catch (e) {
        this.erro = e.response?.status === 401 ? 'E-mail ou senha incorretos.' : mensagemDeErro(e)
      } finally {
        this.carregando = false
      }
    },
  },
}
</script>

<style src="./auth.css"></style>
