<template>
  <div>
    <section class="saldo">
      <div class="saldo-topo">
        <div>
          <span class="eyebrow-claro">CONTA CORRENTE</span>
          <p>Ag {{ conta.agencia }} · Conta {{ conta.numero }}</p>
        </div>
        <v-chip :color="status.cor" :prepend-icon="status.icone" size="small" variant="flat" label>{{ status.texto }}</v-chip>
      </div>
      <p class="rotulo-saldo">
        Saldo disponível
        <v-btn
          :icon="oculto ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
          variant="text"
          size="x-small"
          color="white"
          :aria-label="oculto ? 'Mostrar saldo' : 'Ocultar saldo'"
          @click="oculto = !oculto"
        />
      </p>
      <div class="valor-saldo">{{ oculto ? 'R$ ••••••' : moeda(conta.saldo) }}</div>
    </section>

    <v-alert v-if="conta.status === 'SOB_ANALISE'" type="warning" variant="tonal" class="mt-4" rounded="lg">
      Sua conta está em análise pela equipe de segurança. Você ainda pode movimentá-la.
    </v-alert>
    <v-alert v-else-if="conta.status === 'BLOQUEADA'" type="error" variant="tonal" class="mt-4" rounded="lg">
      Sua conta foi bloqueada por segurança e não envia nem recebe valores. Entre em contato com o banco.
    </v-alert>

    <h2 class="titulo-secao">O que você precisa?</h2>
    <div class="acessos">
      <button v-for="a in acessos" :key="a.texto" @click="a.acao">
        <span><v-icon :icon="a.icone" /></span>{{ a.texto }}
      </button>
    </div>

    <div class="cabecalho-secao">
      <h2 class="titulo-secao">Extrato recente</h2>
      <v-btn variant="text" color="primary" append-icon="mdi-arrow-right" to="/app/extrato">Ver extrato completo</v-btn>
    </div>
    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar o extrato.</p>
      <p v-else-if="!transacoes.length" class="vazio">Nenhuma movimentação nos últimos 30 dias.</p>
      <TransacaoItem v-for="t in transacoes" :key="t.id" :transacao="t" />
    </v-card>

    <MovimentacaoDialog
      v-model="dialogo"
      :tipo="tipoDialogo"
      :conta-id="conta.id"
      :saldo="Number(conta.saldo)"
      @concluida="atualizar"
    />
  </div>
</template>

<script>
import { useContaStore } from '../../stores/conta'
import bancoService from '../../services/bancoService'
import TransacaoItem from '../../components/TransacaoItem.vue'
import MovimentacaoDialog from '../../components/MovimentacaoDialog.vue'
import { moeda, statusConta } from '../../utils/formatar'

export default {
  name: 'HomeView',
  components: { TransacaoItem, MovimentacaoDialog },
  data() {
    return {
      oculto: false,
      transacoes: [],
      carregando: true,
      erro: false,
      dialogo: false,
      tipoDialogo: 'deposito',
    }
  },
  computed: {
    contaStore: () => useContaStore(),
    conta() {
      return this.contaStore.atual
    },
    status() {
      return statusConta[this.conta.status] ?? { texto: this.conta.status, cor: 'secondary' }
    },
    acessos() {
      return [
        { texto: 'Pix', icone: 'mdi-swap-horizontal', acao: () => this.$router.push('/app/pix') },
        { texto: 'Depositar', icone: 'mdi-plus', acao: () => this.abrir('deposito') },
        { texto: 'Sacar', icone: 'mdi-arrow-up', acao: () => this.abrir('saque') },
        { texto: 'Minhas chaves', icone: 'mdi-key-outline', acao: () => this.$router.push('/app/chaves') },
        { texto: 'Extrato', icone: 'mdi-chart-box-outline', acao: () => this.$router.push('/app/extrato') },
      ]
    },
  },
  watch: {
    // Saldo atualizado em segundo plano: traz junto as movimentações recentes, sem piscar a lista
    'contaStore.tique'() {
      this.carregarExtrato(true)
    },
  },
  created() {
    // Ao abrir o início, saldo e extrato vêm juntos (antes só o extrato era buscado e o saldo ficava o do login)
    this.contaStore.sincronizar()
    this.carregarExtrato()
  },
  methods: {
    moeda,
    abrir(tipo) {
      this.tipoDialogo = tipo
      this.dialogo = true
    },
    async carregarExtrato(silencioso = false) {
      if (!this.conta) return
      if (!silencioso) this.carregando = true
      this.erro = false
      try {
        this.transacoes = (await bancoService.extrato(this.conta.id, { size: 5 })).content
      } catch {
        if (!silencioso) this.erro = true
      } finally {
        this.carregando = false
      }
    },
    async atualizar() {
      await Promise.all([this.contaStore.carregar(), this.carregarExtrato()])
    },
  },
}
</script>

<style scoped>
.saldo {
  border-radius: 24px; padding: 24px 28px; color: #fff;
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-primary-darken-1)));
}
.saldo-topo { display: flex; justify-content: space-between; align-items: flex-start; }
.saldo-topo p { margin: 4px 0 0; font-size: 0.8125rem; opacity: 0.85; }
.eyebrow-claro { font-size: 0.75rem; font-weight: 800; letter-spacing: 0.13em; }
.rotulo-saldo { margin: 22px 0 0; font-size: 0.875rem; opacity: 0.9; display: flex; align-items: center; gap: 4px; }
.valor-saldo { font-size: 2.5rem; font-weight: 700; letter-spacing: -0.03em; margin-top: 2px; }
.titulo-secao { font-size: 1.125rem; font-weight: 600; margin: 28px 0 12px; }
.cabecalho-secao { display: flex; justify-content: space-between; align-items: center; }
.cabecalho-secao .titulo-secao { margin: 28px 0 12px; }
.acessos { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
.acessos button {
  display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 8px; border-radius: 16px;
  background: rgb(var(--v-theme-surface)); border: 1px solid rgba(var(--v-border-color), 0.14); font-size: 0.8125rem; font-weight: 600;
}
.acessos button:hover { border-color: rgb(var(--v-theme-primary)); }
.acessos button span {
  width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center;
  background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary));
}
.lista { overflow: hidden; }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; }
@media (max-width: 600px) {
  .acessos { grid-template-columns: repeat(3, 1fr); }
  .valor-saldo { font-size: 2rem; }
}
</style>
