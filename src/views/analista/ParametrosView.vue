<template>
  <div class="pagina">
    <p class="subtitulo">
      Pesos e limiares do modelo de risco. Eles valem a partir da próxima análise; o score das contas só muda depois que
      você rodar uma nova.
    </p>
    <v-progress-linear v-if="carregando" indeterminate color="primary" />
    <v-alert v-else-if="erro" type="warning" variant="tonal" rounded="lg">Não foi possível carregar os parâmetros.</v-alert>

    <v-form v-else @submit.prevent="salvar">
      <v-card variant="outlined" class="grupo">
        <h3>Pesos do modelo</h3>
        <div class="campos">
          <v-text-field v-for="c in pesos" :key="c.chave" v-model="form[c.chave]" :label="c.rotulo" type="number" step="0.1" />
        </div>
      </v-card>
      <v-card variant="outlined" class="grupo">
        <h3>Limiares e janelas</h3>
        <div class="campos">
          <v-text-field v-for="c in limiares" :key="c.chave" v-model="form[c.chave]" :label="c.rotulo" :hint="c.dica" persistent-hint type="number" :min="c.min" :max="c.max" />
        </div>
      </v-card>
      <v-alert v-if="msg" :type="msg.tipo" variant="tonal" class="mt-4" rounded="lg">{{ msg.texto }}</v-alert>
      <div class="acoes"><v-btn color="primary" type="submit" :loading="salvando">Salvar parâmetros</v-btn></div>
    </v-form>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'

export default {
  name: 'ParametrosView',
  data() {
    return {
      form: {},
      carregando: true,
      erro: false,
      salvando: false,
      msg: null,
      pesos: [
        { chave: 'intercepto', rotulo: 'Intercepto' },
        { chave: 'pesoFanIn', rotulo: 'Peso: recebe de muitas contas' },
        { chave: 'pesoFanOut', rotulo: 'Peso: envia para muitas contas' },
        { chave: 'pesoTaxaRepasse', rotulo: 'Peso: taxa de repasse' },
        { chave: 'pesoRepasseRapido', rotulo: 'Peso: repasse rápido' },
        { chave: 'pesoCiclo', rotulo: 'Peso: ciclo de transferências' },
        { chave: 'pesoCentralidade', rotulo: 'Peso: centralidade' },
        { chave: 'pesoContaNova', rotulo: 'Peso: conta recente' },
      ],
      limiares: [
        { chave: 'limiarSuspeita', rotulo: 'Limiar de suspeita (score)', dica: 'De 1 a 99', min: 1, max: 99 },
        { chave: 'limiarLaranja', rotulo: 'Limiar de conta laranja (score)', dica: 'De 2 a 100; precisa ser maior que o de suspeita', min: 2, max: 100 },
        { chave: 'janelaDias', rotulo: 'Janela de análise (dias)', dica: 'De 1 a 365', min: 1, max: 365 },
        { chave: 'repasseRapidoMinutos', rotulo: 'Repasse rápido (minutos)', dica: 'De 1 a 1440', min: 1, max: 1440 },
        { chave: 'cicloMaxComprimento', rotulo: 'Tamanho máximo do ciclo (contas)', dica: 'De 3 a 8', min: 3, max: 8 },
        { chave: 'cicloJanelaHoras', rotulo: 'Janela do ciclo (horas)', dica: 'De 1 a 720', min: 1, max: 720 },
        { chave: 'minTransacoes', rotulo: 'Mínimo de transações para pontuar', dica: 'De 1 a 100', min: 1, max: 100 },
      ],
    }
  },
  async created() {
    try {
      this.form = await motorService.parametros()
    } catch {
      this.erro = true
    } finally {
      this.carregando = false
    }
  },
  methods: {
    async salvar() {
      this.msg = null
      const corpo = {}
      for (const c of [...this.pesos, ...this.limiares]) corpo[c.chave] = Number(this.form[c.chave])
      if (Object.values(corpo).some((v) => !Number.isFinite(v))) {
        this.msg = { tipo: 'error', texto: 'Preencha todos os campos com números.' }
        return
      }
      if (corpo.limiarLaranja <= corpo.limiarSuspeita) {
        this.msg = { tipo: 'error', texto: 'O limiar de conta laranja precisa ser maior que o de suspeita.' }
        return
      }
      this.salvando = true
      try {
        this.form = await motorService.salvarParametros(corpo)
        this.msg = { tipo: 'success', texto: 'Parâmetros salvos. Rode uma nova análise para aplicá-los.' }
      } catch (e) {
        this.msg = { tipo: 'error', texto: mensagemDeErro(e, 'Não foi possível salvar os parâmetros.') }
      } finally {
        this.salvando = false
      }
    },
  },
}
</script>

<style scoped>
.pagina { max-width: 860px; }
.subtitulo { margin: 0 0 16px; font-size: 14px; color: rgb(var(--v-theme-secondary)); }
.grupo { padding: 18px 20px 4px; margin-bottom: 16px; }
.grupo h3 { margin: 0 0 14px; font-size: 17px; font-weight: 600; }
.campos { display: grid; grid-template-columns: repeat(2, 1fr); column-gap: 16px; }
.acoes { display: flex; justify-content: flex-end; margin-top: 12px; }
@media (max-width: 700px) { .campos { grid-template-columns: 1fr; } }
</style>
