<template>
  <div class="pagina">
    <v-progress-linear v-if="carregando" indeterminate color="primary" />
    <v-alert v-else-if="erro" type="warning" variant="tonal" rounded="lg">Não foi possível carregar os parâmetros.</v-alert>

    <v-form v-else @submit.prevent="salvar">
      <div class="aviso-perfil" :class="{ admin: podeEditar }">
        <v-icon :icon="podeEditar ? 'mdi-alert-outline' : 'mdi-lock-outline'" />
        <div>
          <b>{{ podeEditar ? 'Alterações afetam a próxima análise' : 'Modo somente leitura' }}</b>
          <p>
            {{ podeEditar
              ? 'Os novos valores valem a partir da próxima análise; o score das contas só muda depois dela.'
              : 'Somente administradores podem alterar os parâmetros.' }}
          </p>
        </div>
      </div>

      <v-card variant="outlined" class="grupo">
        <h3>Pesos do modelo</h3>
        <div class="pesos">
          <div v-for="c in pesos" :key="c.chave" class="peso">
            <div class="peso-topo"><span>{{ c.rotulo }}</span><b>{{ numero(form[c.chave]) }}</b></div>
            <v-slider
              v-model="form[c.chave]"
              :min="c.min"
              :max="c.max"
              step="0.1"
              color="primary"
              hide-details
              :disabled="!podeEditar"
              :aria-label="c.rotulo"
            />
          </div>
        </div>
      </v-card>

      <v-card variant="outlined" class="grupo">
        <h3>Limiares e janelas</h3>
        <div class="limiares">
          <v-text-field
            v-for="c in limiares"
            :key="c.chave"
            v-model.number="form[c.chave]"
            :label="c.rotulo"
            :hint="podeEditar ? c.dica : undefined"
            persistent-hint
            type="number"
            :min="c.min"
            :max="c.max"
            density="comfortable"
            :readonly="!podeEditar"
          />
        </div>
        <div class="faixas" aria-label="Faixas de classificação do score">
          <span class="normal" :style="{ flexGrow: faixas.normal }">NORMAL · 0–{{ faixas.fimNormal }}</span>
          <span class="suspeita" :style="{ flexGrow: faixas.suspeita }">SUSPEITA · {{ form.limiarSuspeita }}–{{ faixas.fimSuspeita }}</span>
          <span class="laranja" :style="{ flexGrow: faixas.laranja }">LARANJA · {{ form.limiarLaranja }}–100</span>
        </div>
        <small class="ultima">{{ ultimaAlteracao }}</small>
      </v-card>

      <v-alert v-if="msg" type="error" variant="tonal" class="mt-4" rounded="lg">{{ msg.texto }}</v-alert>
      <div v-if="podeEditar" class="acoes"><v-btn color="primary" type="submit" :loading="salvando">Salvar parâmetros</v-btn></div>
    </v-form>
  </div>
</template>

<script>
import motorService from '../../services/motorService'
import { mensagemDeErro } from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import { dataHora } from '../../utils/formatar'
import { useAvisosStore } from '../../stores/avisos'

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
        { chave: 'pesoFanIn', rotulo: 'Fan-in (recebe de muitas contas)', min: 0, max: 10 },
        { chave: 'pesoFanOut', rotulo: 'Fan-out (envia para muitas contas)', min: 0, max: 10 },
        { chave: 'pesoTaxaRepasse', rotulo: 'Taxa de repasse', min: 0, max: 10 },
        { chave: 'pesoRepasseRapido', rotulo: 'Repasse rápido', min: 0, max: 10 },
        { chave: 'pesoCiclo', rotulo: 'Ciclo de transferências', min: 0, max: 10 },
        { chave: 'pesoCentralidade', rotulo: 'Centralidade', min: 0, max: 10 },
        { chave: 'pesoContaNova', rotulo: 'Conta recente', min: 0, max: 10 },
        { chave: 'intercepto', rotulo: 'Intercepto', min: -15, max: 5 },
      ],
      limiares: [
        { chave: 'limiarSuspeita', rotulo: 'Limiar de suspeita', dica: 'Score de 1 a 99', min: 1, max: 99 },
        { chave: 'limiarLaranja', rotulo: 'Limiar de laranja', dica: 'Maior que o de suspeita', min: 2, max: 100 },
        { chave: 'janelaDias', rotulo: 'Janela de análise (dias)', dica: 'De 1 a 365', min: 1, max: 365 },
        { chave: 'repasseRapidoMinutos', rotulo: 'Repasse rápido (min)', dica: 'De 1 a 1440', min: 1, max: 1440 },
        { chave: 'cicloMaxComprimento', rotulo: 'Comprimento máx. do ciclo', dica: 'De 3 a 8 contas', min: 3, max: 8 },
        { chave: 'cicloJanelaHoras', rotulo: 'Janela do ciclo (h)', dica: 'De 1 a 720', min: 1, max: 720 },
        { chave: 'minTransacoes', rotulo: 'Mínimo de transações', dica: 'De 1 a 100', min: 1, max: 100 },
      ],
    }
  },
  computed: {
    // Só esconde o botão e trava os campos: quem garante a regra é o motor (PUT /api/admin/** exige ADMIN)
    podeEditar: () => useAuthStore().role === 'ADMIN',
    faixas() {
      const s = Math.min(Math.max(Number(this.form.limiarSuspeita) || 50, 1), 99)
      const l = Math.min(Math.max(Number(this.form.limiarLaranja) || 80, s + 1), 100)
      return { normal: s, suspeita: l - s, laranja: 101 - l, fimNormal: s - 1, fimSuspeita: l - 1 }
    },
    ultimaAlteracao() {
      if (!this.form.atualizadoEm) return ''
      const quando = dataHora(this.form.atualizadoEm)
      return this.form.atualizadoPor
        ? `Última alteração: ${quando}, por ${this.form.atualizadoPor}`
        : `Valores padrão, sem alterações desde ${quando}`
    },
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
    numero: (v) => Number(v ?? 0).toFixed(1).replace('.', ',').replace('-', '−'),
    async salvar() {
      this.msg = null
      const corpo = {}
      for (const c of [...this.pesos, ...this.limiares]) corpo[c.chave] = Number(this.form[c.chave])
      if (Object.values(corpo).some((v) => !Number.isFinite(v))) {
        this.msg = { tipo: 'error', texto: 'Preencha todos os campos com números.' }
        return
      }
      if (corpo.limiarLaranja <= corpo.limiarSuspeita) {
        this.msg = { tipo: 'error', texto: 'O limiar de laranja precisa ser maior que o de suspeita.' }
        return
      }
      this.salvando = true
      try {
        this.form = await motorService.salvarParametros(corpo)
        useAvisosStore().sucesso('Parâmetros salvos. Rode uma nova análise para aplicá-los.')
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
.pagina { max-width: 980px; }
.aviso-perfil { display: flex; gap: 12px; padding: 14px 16px; border-radius: 12px; margin-bottom: 16px; background: rgba(var(--v-theme-info), 0.1); color: rgb(var(--v-theme-info)); }
.aviso-perfil.admin { background: rgba(var(--v-theme-warning), 0.12); color: rgb(var(--v-theme-warning)); }
.aviso-perfil b { display: block; font-size: 0.875rem; }
.aviso-perfil p { margin: 2px 0 0; font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.grupo { padding: 18px 20px; margin-bottom: 16px; }
.grupo h3 { margin: 0 0 14px; font-size: 1.0625rem; font-weight: 600; }
.pesos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 30px; }
.peso-topo { display: flex; justify-content: space-between; font-size: 0.875rem; }
.limiares { display: grid; grid-template-columns: repeat(4, 1fr); column-gap: 12px; row-gap: 20px; }
.faixas { display: flex; margin: 18px 0 10px; border-radius: 8px; overflow: hidden; font-size: 0.6875rem; font-weight: 800; }
.faixas span { padding: 9px 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-basis: 0; }
.faixas .normal { background: rgb(var(--v-theme-success)); color: rgb(var(--v-theme-on-success)); }
.faixas .suspeita { background: rgb(var(--v-theme-warning)); color: rgb(var(--v-theme-on-warning)); }
.faixas .laranja { background: rgb(var(--v-theme-error)); color: rgb(var(--v-theme-on-error)); }
.ultima { font-size: 0.8125rem; color: rgb(var(--v-theme-secondary)); }
.acoes { display: flex; justify-content: flex-end; margin-top: 12px; }
@media (max-width: 900px) { .pesos { grid-template-columns: 1fr; } .limiares { grid-template-columns: 1fr 1fr; } }
</style>
