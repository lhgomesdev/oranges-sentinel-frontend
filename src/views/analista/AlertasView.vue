<template>
  <div>
    <v-tabs v-model="status" color="primary" class="mb-4" @update:model-value="recarregar">
      <v-tab value="ABERTO">Abertos</v-tab>
      <v-tab value="CONFIRMADO">Fraudes confirmadas</v-tab>
      <v-tab value="FALSO_POSITIVO">Falsos positivos</v-tab>
    </v-tabs>


    <v-card variant="outlined" class="lista">
      <v-progress-linear v-if="carregando" indeterminate color="primary" />
      <p v-else-if="erro" class="vazio">Não foi possível carregar os alertas. Tente de novo em instantes.</p>
      <p v-else-if="!alertas.length" class="vazio">Nenhum alerta nesta aba.</p>
      <div v-for="a in alertas" :key="a.id" class="alerta">
        <v-avatar size="40" :color="corScore(a.score ?? 0)" variant="tonal" aria-hidden="true">{{ a.score ?? '—' }}</v-avatar>
        <div class="corpo">
          <span class="titulo-alerta">
            <router-link :to="`/analista/contas/${a.contaId}`"><b>{{ a.titular ?? `Conta ${a.contaId}` }}</b></router-link>
            <v-chip :color="nivelScore(a.score).cor" :prepend-icon="nivelScore(a.score).icone" size="x-small" variant="tonal" label>
              Score {{ a.score ?? '—' }} · {{ nivelScore(a.score).texto }}
            </v-chip>
          </span>
          <small>{{ a.contaNumero ? `Conta ${a.contaNumero} · ` : '' }}{{ origemAlerta[a.origem] }} · {{ dataHora(a.criadoEm) }}</small>
          <ul v-if="a.motivos.length"><li v-for="m in a.motivos" :key="m">{{ m }}</li></ul>
          <small v-if="a.status !== 'ABERTO'">
            <v-icon :icon="statusAlerta[a.status].icone" size="14" aria-hidden="true" />
            {{ statusAlerta[a.status].texto }} por {{ a.analista ?? 'analista' }}<span v-if="a.observacao"> — “{{ a.observacao }}”</span>
          </small>
        </div>
        <v-btn v-if="a.status === 'ABERTO'" color="primary" variant="tonal" @click="abrirDecisao(a)">Decidir</v-btn>
      </div>
    </v-card>

    <v-pagination v-if="paginas > 1" v-model="pagina" :length="paginas" :total-visible="5" class="mt-4" @update:model-value="carregar" />

    <v-dialog :model-value="!!alvo" max-width="480" @update:model-value="alvo = null">
      <v-card v-if="alvo" class="pa-6">
        <h3 class="titulo-dialogo">Decisão sobre o alerta</h3>
        <p class="texto"><b>{{ alvo.titular ?? `Conta ${alvo.contaId}` }}</b> · score {{ alvo.score ?? '—' }}</p>
        <v-radio-group v-model="decisao" hide-details class="mb-2">
          <v-radio value="CONFIRMADO">
            <template #label><span><b>Confirmar fraude.</b> Bloqueia a conta e estorna os Pix retidos às vítimas.</span></template>
          </v-radio>
          <v-radio value="FALSO_POSITIVO">
            <template #label><span><b>Falso positivo.</b> Reativa a conta e libera os valores retidos.</span></template>
          </v-radio>
        </v-radio-group>
        <v-textarea v-model="observacao" label="Observação (opcional)" rows="2" maxlength="500" counter class="mt-3" />
        <v-alert v-if="erroDecisao" type="error" variant="tonal" class="mb-3" rounded="lg">{{ erroDecisao }}</v-alert>
        <div class="botoes">
          <v-btn variant="text" @click="alvo = null">Cancelar</v-btn>
          <v-btn color="primary" :disabled="!decisao" :loading="enviando" @click="resolver">Registrar decisão</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'
import { useAlertasStore } from '../../stores/alertas'
import { useAvisosStore } from '../../stores/avisos'
import { corScore, nivelScore, dataHora, origemAlerta, statusAlerta } from '../../utils/formatar'

export default {
  name: 'AlertasView',
  data() {
    return {
      status: 'ABERTO',
      alertas: [],
      pagina: 1,
      paginas: 1,
      carregando: true,
      erro: false,
      alvo: null,
      decisao: null,
      observacao: '',
      erroDecisao: '',
      enviando: false,
      origemAlerta,
      statusAlerta,
    }
  },
  created() {
    this.carregar()
  },
  methods: {
    corScore,
    nivelScore,
    dataHora,
    recarregar() {
      this.pagina = 1
      this.carregar()
    },
    async carregar() {
      this.carregando = true
      this.erro = false
      try {
        const r = await motorService.alertas({ status: this.status, page: this.pagina - 1, size: 10 })
        this.alertas = r.content
        this.paginas = r.totalPages
      } catch {
        this.erro = true
      } finally {
        this.carregando = false
      }
    },
    abrirDecisao(alerta) {
      Object.assign(this, { alvo: alerta, decisao: null, observacao: '', erroDecisao: '' })
    },
    async resolver() {
      this.enviando = true
      this.erroDecisao = ''
      try {
        await motorService.resolverAlerta(this.alvo.id, { decisao: this.decisao, observacao: this.observacao || null })
        useAvisosStore().sucesso(
          this.decisao === 'CONFIRMADO'
            ? 'Fraude confirmada: conta bloqueada e Pix retidos estornados.'
            : 'Falso positivo registrado: conta reativada e valores liberados.',
        )
        this.alvo = null
        useAlertasStore().atualizar()
        await this.carregar()
      } catch (e) {
        // 502: o banco não aplicou a decisão; o alerta continua aberto e pode ser tentado de novo.
        this.erroDecisao =
          e.response?.status === 502
            ? 'O banco não conseguiu aplicar a decisão e o alerta continua aberto. Tente de novo em instantes.'
            : mensagemDeErro(e, 'Não foi possível registrar a decisão.')
      } finally {
        this.enviando = false
      }
    },
  },
}
</script>

<style scoped>
.lista { overflow: hidden; }
.vazio { padding: 28px; text-align: center; color: rgb(var(--v-theme-secondary)); margin: 0; }
.alerta { display: flex; align-items: flex-start; gap: 14px; padding: 16px 20px; border-top: 1px solid rgba(var(--v-border-color), 0.14); }
.alerta:first-child { border-top: 0; }
.corpo { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 0.875rem; }
.corpo a { color: inherit; text-decoration: none; }
.titulo-alerta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.corpo a:hover { text-decoration: underline; }
.corpo small { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.corpo ul { margin: 4px 0; padding-left: 18px; font-size: 0.8125rem; }
.titulo-dialogo { margin: 0; font-size: 1.25rem; }
.texto { margin: 6px 0 14px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; }
</style>
