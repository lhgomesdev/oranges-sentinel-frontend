<template>
  <AuthLayout>
    <p class="eyebrow">NOVO POR AQUI?</p>
    <h1 class="titulo">Crie sua conta</h1>
    <p class="subtitulo">O cadastro já abre uma conta corrente para você.</p>

    <v-alert v-if="erro" type="error" variant="tonal" density="compact" class="mb-4">{{ erro }}</v-alert>

    <v-form ref="form" @submit.prevent="cadastrar">
      <label class="rotulo" for="nome">Nome completo</label>
      <v-text-field id="nome" v-model="nome" autocomplete="name" :rules="[obrigatorio]" />

      <label class="rotulo" for="cpf">CPF</label>
      <v-text-field
        id="cpf"
        :model-value="cpf"
        inputmode="numeric"
        placeholder="000.000.000-00"
        maxlength="14"
        :rules="[cpfValido]"
        @input="cpf = aplicarMascara($event, mascaraCpf)"
      />

      <label class="rotulo" for="email">E-mail</label>
      <v-text-field id="email" v-model="email" type="email" autocomplete="username" :rules="[emailValido]" />

      <label class="rotulo" for="senha">Senha</label>
      <v-text-field
        id="senha"
        v-model="senha"
        :type="verSenha ? 'text' : 'password'"
        autocomplete="new-password"
        hint="Mínimo de 6 caracteres"
        :append-inner-icon="verSenha ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
        :rules="[senhaValida]"
        @click:append-inner="verSenha = !verSenha"
      />

      <v-btn type="submit" color="primary" size="x-large" block :loading="carregando">Criar conta</v-btn>
    </v-form>

    <v-divider class="my-6" />
    <p class="troca">Já tem conta? <router-link to="/login">Entrar</router-link></p>
  </AuthLayout>
</template>

<script>
import AuthLayout from '../../components/AuthLayout.vue'
import { useAuthStore } from '../../stores/auth'
import { mensagemDeErro } from '../../services/api'
import { homePorRole } from '../../router'
import { aplicarMascara, mascaraCpf, somenteDigitos } from '../../utils/mascaras'

export default {
  name: 'CadastroView',
  components: { AuthLayout },
  data() {
    return { nome: '', cpf: '', email: '', senha: '', verSenha: false, carregando: false, erro: '' }
  },
  methods: {
    aplicarMascara,
    mascaraCpf,
    obrigatorio: (v) => !!v || 'Campo obrigatório',
    cpfValido: (v) => somenteDigitos(v).length === 11 || 'Informe os 11 dígitos do CPF',
    emailValido: (v) => /.+@.+\..+/.test(v ?? '') || 'Informe um e-mail válido',
    senhaValida: (v) => (v ?? '').length >= 6 || 'Mínimo de 6 caracteres',
    async cadastrar() {
      const { valid } = await this.$refs.form.validate()
      if (!valid) return
      this.carregando = true
      this.erro = ''
      try {
        const auth = useAuthStore()
        await auth.registrar({
          nome: this.nome.trim(),
          cpf: somenteDigitos(this.cpf),
          email: this.email.trim(),
          senha: this.senha,
        })
        this.$router.push(homePorRole[auth.role] ?? '/login')
      } catch (e) {
        this.erro = mensagemDeErro(e)
      } finally {
        this.carregando = false
      }
    },
  },
}
</script>

<style src="./auth.css"></style>
