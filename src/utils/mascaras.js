// Máscaras de digitação. Formatam enquanto a pessoa digita; o valor enviado à API é sempre o "limpo".

export const somenteDigitos = (texto) => String(texto ?? '').replace(/\D/g, '')

/** 12345678901 → 123.456.789-01 (aceita digitação parcial). */
export function mascaraCpf(texto) {
  const d = somenteDigitos(texto).slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

/** 11987654321 → (11) 98765-4321; aceita o +55 na frente e telefone fixo de 10 dígitos. */
export function mascaraTelefone(texto) {
  let d = somenteDigitos(texto)
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  const meio = d.length === 11 ? 7 : 6
  if (d.length <= meio) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`
}

/** Telefone para a chave Pix no padrão que o banco espera: +55DDDNÚMERO. */
export const telefoneParaChave = (texto) => `+55${somenteDigitos(mascaraTelefone(texto))}`

const formatoReais = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const LIMITE_CENTAVOS = 15 // até R$ 9.999.999.999.999,99: evita números que perdem precisão

/**
 * Valor em reais digitado como em caixa eletrônico: os dígitos entram pela direita, nos centavos.
 * "1" → "0,01"; "125050" → "1.250,50". Nunca fica num formato inválido. Vazio continua vazio.
 */
export function mascaraMoeda(texto) {
  const d = somenteDigitos(texto).replace(/^0+/, '').slice(0, LIMITE_CENTAVOS)
  if (!d) return ''
  return formatoReais.format(Number(d) / 100)
}

/**
 * Aplica a máscara no próprio campo, durante o evento `input`. Reescrever o campo direto evita o caso em que o
 * texto formatado não muda (ex.: digitou uma letra) e o Vue não re-renderiza, deixando a letra na tela.
 * Devolve o texto formatado para guardar no estado do componente.
 */
export function aplicarMascara(evento, mascara) {
  const campo = evento.target
  const formatado = mascara(campo.value)
  if (campo.value !== formatado) {
    campo.value = formatado
    // O cursor vai para o fim: as máscaras crescem da esquerda para a direita
    campo.setSelectionRange?.(formatado.length, formatado.length)
  }
  return formatado
}
