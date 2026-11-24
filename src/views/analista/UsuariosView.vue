<template>
  <div>
    <div class="barra">
      <v-text-field
        v-model="busca"
        placeholder="Buscar por nome ou e-mail"
        prepend-inner-icon="mdi-magnify"
        density="comfortable"
        variant="outlined"
        hide-details
        clearable
        class="busca"
      />
      <v-select
        v-model="perfil"
        :items="filtrosPerfil"
        density="comfortable"
        variant="outlined"
        hide-details
        class="filtro"
        @update:model-value="recarregar"
      />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="abrirNovo">Novo usuário</v-btn>
    </div>


    <v-card variant="outlined" class="tabela">
      <div class="linha cabecalho">
        <span>NOME</span><span>E-MAIL</span><span>PERFIL</span><span>SITUAÇÃO</span><span>CADASTRO</span><span>AÇÕES</span>
      </div>
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar os usuários. Tente de novo em instantes.</p>
      <p v-else-if="!visiveis.length" class="vazio">Nenhum usuário encontrado.</p>
      <div v-for="u in visiveis" :key="u.id" class="linha" :class="{ inativo: !u.ativo }">
        <b>{{ u.nome }}<span v-if="u.id === meuId" class="voce"> (você)</span></b>
        <span class="email">{{ u.email }}</span>
        <span><v-chip :color="corPerfil[u.role]" size="small" variant="tonal" label>{{ u.role }}</v-chip></span>
        <span><v-chip :color="u.ativo ? 'success' : 'secondary'" size="small" variant="tonal" label>{{ u.ativo ? 'Ativo' : 'Inativo' }}</v-chip></span>
        <span>{{ dataCurta(u.criadoEm) }}</span>
        <v-menu>
          <template #activator="{ props }">
            <v-btn v-bind="props" icon="mdi-dots-horizontal" variant="text" size="small" :aria-label="`Ações para ${u.nome}`" />
          </template>
          <v-list density="compact">
            <v-list-item
              v-for="r in perfis.filter((p) => p !== u.role)"
              :key="r"
              :disabled="u.id === meuId"
              :title="`Alterar perfil para ${r}`"
              @click="alterar(u, { role: r })"
            />
            <v-list-item
              :disabled="u.id === meuId"
              :title="u.ativo ? 'Desativar acesso' : 'Reativar acesso'"
              @click="u.ativo ? (desativando = u) : alterar(u, { ativo: true })"
            />
          </v-list>
        </v-menu>
      </div>
    </v-card>

    <v-pagination v-if="paginas > 1" v-model="pagina" :length="paginas" :total-visible="5" class="mt-4" @update:model-value="carregar" />

    <v-dialog v-model="novoAberto" max-width="440">
      <v-card class="pa-6">
        <h3 class="titulo-dialogo">Novo usuário</h3>
        <p class="texto">Cadastre um cliente ou membro da equipe.</p>
        <v-form ref="formNovo" @submit.prevent="criar">
          <v-text-field v-model="novo.nome" label="Nome completo" :rules="[obrigatorio]" />
          <v-text-field
            :model-value="novo.cpf"
            label="CPF"
            inputmode="numeric"
            placeholder="000.000.000-00"
            maxlength="14"
            :rules="[obrigatorio, cpfValido]"
            @input="novo.cpf = aplicarMascara($event, mascaraCpf)"
          />
          <v-text-field v-model="novo.email" label="E-mail" type="email" :rules="[obrigatorio, emailValido]" />
          <v-text-field v-model="novo.senha" label="Senha" type="password" :rules="[obrigatorio, senhaValida]" />
          <v-select v-model="novo.role" :items="['ANALISTA', 'ADMIN', 'CLIENTE']" label="Perfil" />
          <v-alert v-if="erroNovo" type="error" variant="tonal" class="mb-3" rounded="lg">{{ erroNovo }}</v-alert>
          <v-btn color="primary" type="submit" block :loading="enviando">Cadastrar usuário</v-btn>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog :model-value="!!desativando" max-width="440" @update:model-value="desativando = null">
      <v-card v-if="desativando" class="pa-6">
        <h3 class="titulo-dialogo">Desativar acesso?</h3>
        <p class="texto">
          <b>{{ desativando.nome }}</b> não conseguirá mais entrar no OrangeSentinel. Os dados e o histórico continuam
          guardados, e você pode reativar o acesso depois.
        </p>
        <div class="botoes">
          <v-btn variant="text" @click="desativando = null">Cancelar</v-btn>
          <v-btn color="error" :loading="enviando" @click="alterar(desativando, { ativo: false })">Desativar</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import authService from '../../services/authService'
import { mensagemDeErro } from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import { dataCurta } from '../../utils/formatar'
import { aplicarMascara, mascaraCpf, somenteDigitos } from '../../utils/mascaras'
import { useAvisosStore } from '../../stores/avisos'

const perfis = ['CLIENTE', 'ANALISTA', 'ADMIN']
const novoVazio = () => ({ nome: '', cpf: '', email: '', senha: '', role: 'ANALISTA' })

export default {
  name: 'UsuariosView',
  data() {
    return {
      usuarios: [],
      perfil: null,
      busca: '',
      pagina: 1,
      paginas: 1,
      carregando: true,
      erro: false,
      novoAberto: false,
      novo: novoVazio(),
      erroNovo: '',
      desativando: null,
      enviando: false,
      perfis,
      filtrosPerfil: [
        { title: 'Todos os perfis', value: null },
        { title: 'ADMIN', value: 'ADMIN' },
        { title: 'ANALISTA', value: 'ANALISTA' },
        { title: 'CLIENTE', value: 'CLIENTE' },
      ],
      corPerfil: { CLIENTE: 'secondary', ANALISTA: 'info', ADMIN: 'primary' },
    }
  },
  computed: {
    meuId: () => useAuthStore().usuario?.id,
    // A API pagina e filtra por perfil; a busca por nome/e-mail é feita na página carregada
    visiveis() {
      const termo = (this.busca ?? '').trim().toLowerCase()
      if (!termo) return this.usuarios
      return this.usuarios.filter((u) => u.nome.toLowerCase().includes(termo) || u.email.toLowerCase().includes(termo))
    },
  },
  created() {
    this.carregar()
  },
  methods: {
    dataCurta,
    obrigatorio: (v) => !!(v && String(v).trim()) || 'Campo obrigatório',
    cpfValido: (v) => somenteDigitos(v).length === 11 || 'Informe os 11 dígitos do CPF',
    aplicarMascara,
    mascaraCpf,
    emailValido: (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v ?? '') || 'E-mail inválido',
    senhaValida: (v) => (v ?? '').length >= 6 || 'Mínimo de 6 caracteres',
    recarregar() {
      this.pagina = 1
      this.carregar()
    },
    async carregar() {
      this.carregando = true
      this.erro = false
      try {
        const r = await authService.usuarios({ role: this.perfil ?? undefined, page: this.pagina - 1, size: 15 })
        this.usuarios = r.content
        this.paginas = Math.max(1, r.totalPages)
      } catch {
        this.erro = true
      } finally {
        this.carregando = false
      }
    },
    abrirNovo() {
      this.novo = novoVazio()
      this.erroNovo = ''
      this.novoAberto = true
    },
    async criar() {
      const { valid } = await this.$refs.formNovo.validate()
      if (!valid) return
      this.enviando = true
      this.erroNovo = ''
      try {
        const u = await authService.criarUsuario({
          ...this.novo,
          nome: this.novo.nome.trim(),
          cpf: somenteDigitos(this.novo.cpf),
          email: this.novo.email.trim(),
        })
        this.novoAberto = false
        useAvisosStore().sucesso(`${u.nome} cadastrado com o perfil ${u.role}.`)
        this.carregar()
      } catch (e) {
        this.erroNovo = mensagemDeErro(e, 'Não foi possível cadastrar o usuário.')
      } finally {
        this.enviando = false
      }
    },
    async alterar(usuario, mudanca) {
      this.enviando = true
      try {
        const atualizado = await authService.alterarUsuario(usuario.id, mudanca)
        Object.assign(usuario, atualizado)
        useAvisosStore().sucesso(`${atualizado.nome} atualizado.`)
      } catch (e) {
        useAvisosStore().erro(mensagemDeErro(e, 'Não foi possível atualizar o usuário.'))
      } finally {
        this.enviando = false
        this.desativando = null
      }
    },
  },
}
</script>

<style scoped>
.barra { display: flex; gap: 10px; align-items: center; justify-content: flex-end; margin-bottom: 14px; flex-wrap: wrap; }
.busca { max-width: 300px; }
.filtro { max-width: 190px; }
.tabela { overflow-x: auto; }
.linha { display: grid; grid-template-columns: 1.2fr 1.5fr 0.8fr 0.8fr 0.9fr 0.4fr; align-items: center; gap: 10px; min-width: 760px; padding: 10px 16px; border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); font-size: 0.875rem; }
.linha.cabecalho { border-top: 0; background: rgb(var(--v-theme-background)); font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; color: rgb(var(--v-theme-secondary)); }
.linha.inativo b, .linha.inativo .email { opacity: 0.6; }
.email { color: rgb(var(--v-theme-secondary)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.voce { font-weight: 400; color: rgb(var(--v-theme-secondary)); }
.vazio { padding: 24px 16px; margin: 0; color: rgb(var(--v-theme-secondary)); }
.titulo-dialogo { margin: 0 0 6px; font-size: 1.25rem; font-weight: 600; }
.texto { margin: 0 0 18px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
</style>
