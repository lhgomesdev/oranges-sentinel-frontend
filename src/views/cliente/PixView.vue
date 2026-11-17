<template>
  <div class="fluxo">
    <v-card v-if="resultado" class="resultado" :class="tom.classe" variant="outlined">
      <span class="icone-resultado"><v-icon :icon="tom.icone" size="36" /></span>
      <p class="eyebrow">{{ resultado.status === 'CONCLUIDA' ? 'TRANSAÇÃO CONCLUÍDA' : 'PROTEÇÃO SENTINEL' }}</p>
      <h2>{{ tom.titulo }}</h2>
      <p class="texto-resultado">{{ tom.texto }}</p>
      <!-- O motivo técnico fica com a equipe antifraude; o cliente vê só a explicação genérica -->
      <details v-if="resultado.status !== 'CONCLUIDA'" class="ajuda-sentinel">
        <summary>Entenda a proteção Sentinel</summary>
        <p>
          Alguns Pix podem ser retidos ou recusados quando nossos sistemas identificam sinais incomuns. A equipe de
          segurança revisa a transação sem expor dados de outras pessoas.
        </p>
      </details>
      <div class="botoes-resultado">
        <v-btn color="primary" @click="reiniciar">Enviar outro Pix</v-btn>
        <v-btn variant="outlined" to="/app">Voltar ao início</v-btn>
      </div>
    </v-card>

    <template v-else>
      <div class="cabeca">
        <v-btn v-if="passo > 1" icon="mdi-chevron-left" variant="outlined" size="small" aria-label="Voltar" @click="passo--" />
        <div>
          <p class="eyebrow">ÁREA PIX</p>
          <h2>Enviar Pix</h2>
        </div>
        <span class="passo">Passo {{ passo }} de 3</span>
      </div>
      <div class="passos"><i v-for="n in 3" :key="n" :class="{ ativo: n <= passo }" /></div>

      <v-card variant="outlined" class="cartao">
        <v-form v-if="passo === 1" @submit.prevent="irParaValor">
          <h3>Para quem você vai enviar?</h3>
          <p>Digite uma chave CPF, e-mail, telefone ou aleatória.</p>
          <div class="origem">
            <span class="sigla">OS</span>
            <span><b>Conta corrente · {{ conta.numero }}</b><small>Saldo: {{ moeda(conta.saldo) }}</small></span>
          </div>
          <v-text-field
            v-model.trim="chave"
            label="Chave Pix"
            prepend-inner-icon="mdi-magnify"
            placeholder="Digite ou cole a chave Pix"
            autofocus
            :error-messages="erros.chave"
          />
          <v-btn color="primary" block size="large" type="submit" append-icon="mdi-arrow-right">Continuar</v-btn>
        </v-form>

        <v-form v-else-if="passo === 2" @submit.prevent="revisar">
          <h3>Qual é o valor?</h3>
          <p>Seu saldo disponível é {{ moeda(conta.saldo) }}.</p>
          <v-text-field
            v-model="valor"
            label="Valor"
            prefix="R$"
            inputmode="decimal"
            placeholder="0,00"
            autofocus
            :error-messages="erros.valor"
          />
          <v-textarea v-model="descricao" label="Descrição (opcional)" maxlength="140" rows="2" counter placeholder="Ex.: Jantar de sexta-feira" />
          <v-btn color="primary" block size="large" type="submit" append-icon="mdi-arrow-right">Revisar Pix</v-btn>
        </v-form>

        <div v-else>
          <h3>Confira os dados</h3>
          <p>Revise antes de confirmar o envio.</p>
          <dl class="resumo">
            <div><dt>Valor</dt><dd class="grande">{{ moeda(valorNumero) }}</dd></div>
            <div><dt>Chave Pix</dt><dd>{{ chave }}</dd></div>
            <div v-if="descricao"><dt>Descrição</dt><dd>{{ descricao }}</dd></div>
            <div><dt>Da conta</dt><dd>Corrente · {{ conta.numero }}</dd></div>
          </dl>
          <div class="nota">
            <v-icon icon="mdi-shield-check-outline" />
            <span><b>Transação protegida</b> Seus dados serão analisados pela Sentinel antes do envio.</span>
          </div>
          <v-alert v-if="erro" type="error" variant="tonal" class="mb-3" rounded="lg">{{ erro }}</v-alert>
          <v-btn color="primary" block size="large" :loading="enviando" @click="confirmar">Confirmar e enviar</v-btn>
        </div>
      </v-card>
    </template>
  </div>
</template>

<script>
import { useContaStore } from '../../stores/conta'
import bancoService from '../../services/bancoService'
import { mensagemDeErro } from '../../services/api'
import { lerValor, moeda } from '../../utils/formatar'

export default {
  name: 'PixView',
  data() {
    return {
      passo: 1,
      chave: '',
      valor: '',
      descricao: '',
      erros: { chave: '', valor: '' },
      erro: '',
      enviando: false,
      resultado: null,
      idempotencia: crypto.randomUUID(),
    }
  },
  computed: {
    contaStore: () => useContaStore(),
    conta() {
      return this.contaStore.atual
    },
    valorNumero() {
      return lerValor(this.valor)
    },
    tom() {
      const r = this.resultado
      const valor = moeda(r.valor)
      const para = r.destino?.titular ? ` para ${r.destino.titular}` : ''
      if (r.status === 'CONCLUIDA') {
        return { classe: 'sucesso', icone: 'mdi-check', titulo: 'Pix enviado', texto: `${valor} enviados${para}.` }
      }
      if (r.status === 'RETIDA') {
        return {
          classe: 'retido',
          icone: 'mdi-shield-alert-outline',
          titulo: 'Seu Pix foi retido para análise',
          texto: `${valor} ficam retidos até a equipe de segurança concluir a análise. Se for identificado golpe, o valor volta para você.`,
        }
      }
      return {
        classe: 'recusado',
        icone: 'mdi-alert-outline',
        titulo: 'Pix recusado',
        texto: 'O Pix não foi realizado e nenhum valor saiu da sua conta.',
      }
    },
  },
  methods: {
    moeda,
    irParaValor() {
      this.erros.chave = this.chave ? '' : 'Informe a chave Pix de quem vai receber.'
      if (!this.erros.chave) this.passo = 2
    },
    revisar() {
      const v = this.valorNumero
      if (!(v > 0)) this.erros.valor = 'Informe um valor maior que zero, por exemplo 250,00.'
      else if (v > Number(this.conta.saldo)) this.erros.valor = `Saldo insuficiente. Você tem ${moeda(this.conta.saldo)}.`
      else this.erros.valor = ''
      if (this.erros.valor) return
      this.erro = ''
      this.idempotencia = crypto.randomUUID()
      this.passo = 3
    },
    async confirmar() {
      this.enviando = true
      this.erro = ''
      try {
        this.resultado = await bancoService.pix(
          {
            contaOrigemId: this.conta.id,
            chaveDestino: this.chave,
            valor: this.valorNumero,
            descricao: this.descricao || null,
          },
          this.idempotencia,
        )
        this.contaStore.carregar()
      } catch (e) {
        this.erro = mensagemDeErro(e, 'Não foi possível enviar o Pix agora. Confira os dados e tente de novo.')
      } finally {
        this.enviando = false
      }
    },
    reiniciar() {
      Object.assign(this, { passo: 1, chave: '', valor: '', descricao: '', erro: '', resultado: null })
      this.erros = { chave: '', valor: '' }
    },
  },
}
</script>

<style scoped>
.fluxo { max-width: 520px; margin: 0 auto; }
.cabeca { display: flex; align-items: center; gap: 14px; }
.cabeca > div { flex: 1; }
.cabeca h2 { margin: 2px 0 0; font-size: 24px; font-weight: 600; }
.passo { font-size: 13px; color: rgb(var(--v-theme-secondary)); }
.passos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 16px 0; }
.passos i { height: 4px; border-radius: 4px; background: rgba(var(--v-border-color), 0.14); }
.passos i.ativo { background: rgb(var(--v-theme-primary)); }
.cartao { padding: 24px; }
.cartao h3 { margin: 0; font-size: 20px; font-weight: 600; }
.cartao p { margin: 6px 0 18px; font-size: 14px; color: rgb(var(--v-theme-secondary)); }
.origem { display: flex; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 14px; background: rgb(var(--v-theme-background)); margin-bottom: 18px; font-size: 14px; }
.origem span:last-child { display: flex; flex-direction: column; }
.origem small { color: rgb(var(--v-theme-secondary)); }
.sigla { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: rgb(var(--v-theme-primary)); color: #fff; font-weight: 800; font-size: 13px; }
.resumo { margin: 0 0 18px; display: flex; flex-direction: column; gap: 10px; }
.resumo div { display: flex; justify-content: space-between; gap: 16px; font-size: 14px; }
.resumo dt { color: rgb(var(--v-theme-secondary)); }
.resumo dd { margin: 0; font-weight: 600; text-align: right; word-break: break-all; }
.resumo dd.grande { font-size: 22px; }
.nota { display: flex; gap: 10px; padding: 12px 14px; border-radius: 12px; background: rgb(var(--v-theme-rose)); font-size: 13px; margin-bottom: 18px; color: rgb(var(--v-theme-on-surface)); }
.resultado { padding: 36px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; }
.resultado h2 { margin: 6px 0 8px; font-size: 24px; font-weight: 600; }
.texto-resultado { margin: 0 0 8px; color: rgb(var(--v-theme-secondary)); max-width: 380px; }
.ajuda-sentinel { max-width: 420px; margin: 0 0 12px; text-align: left; }
.ajuda-sentinel summary { color: rgb(var(--v-theme-primary)); font-size: 13px; font-weight: 700; cursor: pointer; text-align: center; }
.ajuda-sentinel p { margin: 8px 0 0; padding: 12px; border-radius: 9px; font-size: 13px; background: rgb(var(--v-theme-background)); color: rgb(var(--v-theme-secondary)); }
.icone-resultado { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; margin-bottom: 14px; }
.sucesso .icone-resultado { background: rgba(var(--v-theme-success), 0.14); color: rgb(var(--v-theme-success)); }
.retido .icone-resultado { background: rgba(var(--v-theme-warning), 0.18); color: rgb(var(--v-theme-warning)); }
.recusado .icone-resultado { background: rgb(var(--v-theme-rose)); color: rgb(var(--v-theme-primary)); }
.botoes-resultado { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap; justify-content: center; }
</style>
