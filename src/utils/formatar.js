const moedaBR = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const moeda = (valor) => moedaBR.format(Number(valor ?? 0))

export function dataHora(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date()
  ontem.setDate(hoje.getDate() - 1)
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (d.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`
  if (d.toDateString() === ontem.toDateString()) return `Ontem, ${hora}`
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}, ${hora}`
}

export function dataCurta(iso) {
  return iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
}

export const iniciais = (nome = '') =>
  nome
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

// Aceita "1.250,50", "1250,5" ou "1250.50" e devolve um número (NaN se inválido).
export function lerValor(texto) {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '')
  if (!limpo) return NaN
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN
}

export const rotuloChave = { CPF: 'CPF', EMAIL: 'E-mail', TELEFONE: 'Telefone', ALEATORIA: 'Aleatória' }

// Estado da transação: texto e cor do chip.
export const statusTransacao = {
  CONCLUIDA: { texto: 'Concluída', cor: 'success' },
  RETIDA: { texto: 'Retida', cor: 'warning' },
  RECUSADA: { texto: 'Recusada', cor: 'error' },
  ESTORNADA: { texto: 'Estornada', cor: 'info' },
}

export const statusConta = {
  ATIVA: { texto: 'Ativa', cor: 'success' },
  SOB_ANALISE: { texto: 'Sob análise', cor: 'warning' },
  BLOQUEADA: { texto: 'Bloqueada', cor: 'error' },
  ENCERRADA: { texto: 'Encerrada', cor: 'secondary' },
}

export function tituloTransacao(t) {
  if (t.tipo === 'DEPOSITO') return 'Depósito'
  if (t.tipo === 'SAQUE') return 'Saque'
  return t.direcao === 'ENTRADA' ? 'Pix recebido' : 'Pix enviado'
}

export function descricaoTransacao(t) {
  const outra = t.direcao === 'ENTRADA' ? t.origem : t.destino
  const quem = outra?.titular ?? (t.tipo === 'DEPOSITO' ? 'Sua conta' : 'Fora do banco')
  return [quem, t.descricao].filter(Boolean).join(' · ')
}

// Classificação de risco do motor: texto e cor do chip (o status da conta usa `statusConta`).
export const classificacaoRisco = {
  NORMAL: { texto: 'Normal', cor: 'success' },
  SUSPEITA: { texto: 'Suspeita', cor: 'warning' },
  LARANJA: { texto: 'Laranja', cor: 'error' },
}

export const statusAlerta = {
  ABERTO: { texto: 'Aberto', cor: 'warning' },
  CONFIRMADO: { texto: 'Fraude confirmada', cor: 'error' },
  FALSO_POSITIVO: { texto: 'Falso positivo', cor: 'success' },
}

export const origemAlerta = { TEMPO_REAL: 'Tempo real', BATCH: 'Análise em lote' }

// Faixa de cor da barra de score: segue os limiares padrão do modelo (50 e 80).
export const corScore = (score) => (score >= 80 ? 'error' : score >= 50 ? 'warning' : 'success')

export const percentual = (v) => `${(Number(v ?? 0) * 100).toFixed(1).replace('.', ',')}%`

export function duracao(ms) {
  if (ms == null) return ''
  return ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1).replace('.', ',')} s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`
}
