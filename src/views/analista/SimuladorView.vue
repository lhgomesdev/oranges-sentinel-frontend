<template>
  <div class="pagina" :class="{ larga: aba === 'rede' }">
    <v-tabs v-model="aba" color="primary" class="abas">
      <v-tab value="gerar" prepend-icon="mdi-database-plus-outline">Gerar dados</v-tab>
      <v-tab value="rede" prepend-icon="mdi-graph-outline">Rede ao vivo</v-tab>
      <v-tab value="qualidade" prepend-icon="mdi-chart-box-outline">Qualidade do modelo</v-tab>
    </v-tabs>

    <RedeSimulacao v-if="aba === 'rede'" />

    <template v-if="aba === 'gerar'">
    <p class="subtitulo">
      Gera clientes, contas e transações sintéticas (com padrões de contas laranja) nos três serviços e mede a qualidade do
      modelo. Em produção o motor tem pouca memória: comece com poucos clientes.
    </p>

    <v-card variant="outlined" class="bloco">
      <h3>Gerar dados</h3>
      <div class="campos">
        <v-text-field v-for="c in campos" :key="c.chave" v-model="form[c.chave]" :label="c.rotulo" :hint="c.dica" persistent-hint type="number" />
      </div>
      <v-alert v-if="msg" :type="msg.tipo" variant="tonal" class="mt-4" rounded="lg">{{ msg.texto }}</v-alert>
      <div class="acoes">
        <v-btn variant="outlined" color="primary" :loading="limpando" @click="confirmarLimpar = true">Remover dados simulados</v-btn>
        <v-btn color="primary" :loading="gerando" @click="gerar">Gerar simulação</v-btn>
      </div>
      <p v-if="gerando" class="aviso">Gerando… isto pode levar alguns minutos.</p>
      <div v-if="msg?.tipo === 'success' && geradaAgora" class="proximo">
        <v-btn variant="text" color="primary" append-icon="mdi-arrow-right" @click="aba = 'rede'">Ver a rede ao vivo</v-btn>
      </div>
    </v-card>
    </template>

    <v-card v-if="aba === 'qualidade'" variant="outlined" class="bloco">
      <div class="topo">
        <div><h3>Qualidade do modelo</h3><p>Compara a classificação do motor com o rótulo verdadeiro da simulação.</p></div>
        <v-btn variant="text" color="primary" prepend-icon="mdi-refresh" :loading="carregandoAvaliacao" @click="carregarAvaliacao">Atualizar</v-btn>
      </div>
      <p v-if="erroAvaliacao" class="vazio">Não foi possível carregar a avaliação.</p>
      <p v-else-if="!avaliacao || !avaliacao.contasAvaliadas" class="vazio">Sem contas avaliadas. Gere uma simulação e rode a análise no Dashboard.</p>
      <template v-else>
        <div class="metricas">
          <div v-for="m in metricas" :key="m.texto"><small>{{ m.texto }}</small><b>{{ m.valor }}</b></div>
        </div>
        <p class="detalhe">
          {{ avaliacao.contasAvaliadas }} contas avaliadas, {{ avaliacao.laranjasReais }} laranjas reais. Acertos:
          {{ avaliacao.laranja.verdadeirosPositivos }} · falsos positivos: {{ avaliacao.laranja.falsosPositivos }} · falsos
          negativos: {{ avaliacao.laranja.falsosNegativos }}.
        </p>
        <v-table density="compact">
          <thead><tr><th>Cenário</th><th>Contas</th><th>Classificadas laranja</th><th>Suspeita ou mais</th><th>Score médio</th></tr></thead>
          <tbody>
            <tr v-for="c in avaliacao.porCenario" :key="c.cenario">
              <td>{{ c.cenario }}</td><td>{{ c.contas }}</td><td>{{ c.classificadasLaranja }}</td>
              <td>{{ c.classificadasSuspeitaOuMais }}</td><td>{{ c.scoreMedio.toFixed(1).replace('.', ',') }}</td>
            </tr>
          </tbody>
        </v-table>
        <div v-if="avaliacao.falsosNegativos.length" class="erros">
          <b>Laranjas que o modelo não pegou</b>
          <router-link v-for="e in avaliacao.falsosNegativos" :key="e.contaId" :to="`/analista/contas/${e.contaId}`">
            Conta {{ e.contaId }} · {{ e.cenario }} · score {{ e.score }} ({{ e.classificacao }})
          </router-link>
        </div>
      </template>
    </v-card>

    <v-dialog v-model="confirmarLimpar" max-width="420">
      <v-card class="pa-6">
        <h3 class="titulo-dialogo">Remover dados simulados?</h3>
        <p class="texto">
          Remove os usuários, contas e transações da simulação. Transações entre contas reais e simuladas também somem, sem
          ajustar o saldo das contas reais.
        </p>
        <div class="botoes">
          <v-btn variant="text" @click="confirmarLimpar = false">Cancelar</v-btn>
          <v-btn color="primary" :loading="limpando" @click="limpar">Remover</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import RedeSimulacao from '../../components/simulador/RedeSimulacao.vue'
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'
import { percentual } from '../../utils/formatar'

export default {
  name: 'SimuladorView',
  components: { RedeSimulacao },
  data() {
    return {
      aba: 'gerar',
      geradaAgora: false,
      form: { seed: 42, clientesNormais: 100, redesFunil: 2, redesDispersao: 1, cadeias: 1, ciclos: 1, dias: 30 },
      campos: [
        { chave: 'seed', rotulo: 'Seed', dica: 'Mesma seed, mesmos dados' },
        { chave: 'clientesNormais', rotulo: 'Clientes normais', dica: 'De 10 a 2000' },
        { chave: 'redesFunil', rotulo: 'Redes de funil', dica: 'De 0 a 50' },
        { chave: 'redesDispersao', rotulo: 'Redes de dispersão', dica: 'De 0 a 50' },
        { chave: 'cadeias', rotulo: 'Cadeias de repasse', dica: 'De 0 a 50' },
        { chave: 'ciclos', rotulo: 'Ciclos', dica: 'De 0 a 50' },
        { chave: 'dias', rotulo: 'Dias de histórico', dica: 'De 7 a 90' },
      ],
      gerando: false,
      limpando: false,
      confirmarLimpar: false,
      msg: null,
      avaliacao: null,
      carregandoAvaliacao: false,
      erroAvaliacao: false,
    }
  },
  computed: {
    metricas() {
      const l = this.avaliacao.laranja
      return [
        { texto: 'Precisão', valor: percentual(l.precisao) },
        { texto: 'Recall', valor: percentual(l.recall) },
        { texto: 'F1', valor: percentual(l.f1) },
        { texto: 'Acurácia', valor: percentual(l.acuracia) },
      ]
    },
  },
  created() {
    this.carregarAvaliacao()
  },
  methods: {
    async carregarAvaliacao() {
      this.carregandoAvaliacao = true
      this.erroAvaliacao = false
      try {
        this.avaliacao = await motorService.avaliacao()
      } catch {
        this.erroAvaliacao = true
      } finally {
        this.carregandoAvaliacao = false
      }
    },
    async gerar() {
      this.msg = null
      this.geradaAgora = false
      this.gerando = true
      try {
        const corpo = {}
        for (const c of this.campos) corpo[c.chave] = Number(this.form[c.chave])
        const r = await motorService.simular(corpo)
        this.msg = {
          tipo: 'success',
          texto: `Simulação criada: ${r.contas} contas, ${r.transacoes} transações e ${r.contasLaranja} contas laranja. Senha dos usuários simulados: ${r.senhaUsuariosSimulados}. Rode a análise no Dashboard para avaliar o modelo.`,
        }
        this.geradaAgora = true
        await this.carregarAvaliacao()
      } catch (e) {
        this.msg = { tipo: 'error', texto: mensagemDeErro(e, 'Não foi possível gerar a simulação.') }
      } finally {
        this.gerando = false
      }
    },
    async limpar() {
      this.limpando = true
      try {
        await motorService.limparSimulacao()
        this.confirmarLimpar = false
        this.msg = { tipo: 'success', texto: 'Dados simulados removidos.' }
        await this.carregarAvaliacao()
      } catch (e) {
        this.confirmarLimpar = false
        this.msg = { tipo: 'error', texto: mensagemDeErro(e, 'Não foi possível remover os dados simulados.') }
      } finally {
        this.limpando = false
      }
    },
  },
}
</script>

<style scoped>
.pagina { max-width: 900px; }
.pagina.larga { max-width: none; }
.abas { margin-bottom: 16px; border-bottom: 1px solid rgba(var(--v-border-color), 0.12); }
.proximo { display: flex; justify-content: flex-end; margin-top: 4px; }
.subtitulo { margin: 0 0 16px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.bloco { padding: 18px 20px; margin-bottom: 16px; }
.bloco h3 { margin: 0 0 12px; font-size: 1.0625rem; font-weight: 600; }
.campos { display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 16px; row-gap: 4px; }
.acoes { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; flex-wrap: wrap; }
.aviso { margin: 10px 0 0; text-align: right; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.topo h3 { margin: 0; }
.topo p { margin: 2px 0 12px; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.vazio { margin: 0; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.metricas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 8px; }
.metricas div { display: flex; flex-direction: column; padding: 12px; border-radius: 12px; background: rgb(var(--v-theme-rose)); }
.metricas small { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.metricas b { font-size: 1.5rem; }
.detalhe { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); margin: 8px 0 12px; }
.erros { display: flex; flex-direction: column; gap: 4px; margin-top: 14px; font-size: 0.875rem; }
.erros a { color: rgb(var(--v-theme-primary)); text-decoration: none; }
.titulo-dialogo { margin: 0; font-size: 1.25rem; }
.texto { margin: 6px 0 16px; font-size: 0.875rem; color: rgb(var(--v-theme-secondary)); }
.botoes { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 700px) { .campos { grid-template-columns: 1fr; } .metricas { grid-template-columns: repeat(2, 1fr); } }
</style>
