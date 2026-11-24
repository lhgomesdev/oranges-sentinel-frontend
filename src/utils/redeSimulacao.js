import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'

// Papel de cada conta simulada. As laranjas têm uma forma própria por cenário: a rede continua legível no modo
// preto e branco, em que as cores não bastam.
export const CENARIOS = {
  CLIENTE_NORMAL: { texto: 'Cliente', laranja: false, forma: 'circulo' },
  EMPREGADOR: { texto: 'Empresa', laranja: false, forma: 'circulo' },
  COMERCIO: { texto: 'Comércio', laranja: false, forma: 'circulo' },
  FUNIL: { texto: 'Funil', laranja: true, forma: 'triangulo' },
  DISPERSAO: { texto: 'Dispersão', laranja: true, forma: 'losango' },
  CADEIA: { texto: 'Cadeia', laranja: true, forma: 'quadrado' },
  CICLO: { texto: 'Ciclo', laranja: true, forma: 'anel' },
}

/** Quantos elementos de `lista` (crescente) são ≤ `x`. */
export function contarAte(lista, x) {
  let lo = 0
  let hi = lista.length
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (lista[m] <= x) lo = m + 1
    else hi = m
  }
  return lo
}

/**
 * Converte a resposta de GET /api/admin/simulacao/rede em estruturas prontas para a reprodução: eventos com índices
 * de nó e de aresta, somas acumuladas (contadores sem percorrer a lista a cada quadro) e a posição de cada conta.
 */
export function prepararRede(rede) {
  const nos = rede.nos.map((n, i) => ({ ...n, i, primeiro: Infinity, vitima: false, x: 0, y: 0 }))
  const porId = new Map(nos.map((n) => [n.id, n]))
  const arestas = []
  const indiceAresta = new Map()
  const eventos = []

  for (const e of rede.eventos) {
    const o = porId.get(e.origem)
    const d = e.destino == null ? null : porId.get(e.destino)
    if (!o || (e.destino != null && !d)) continue
    const t = Date.parse(e.timestamp)
    let a = -1
    if (d) {
      const chave = `${o.i}>${d.i}`
      a = indiceAresta.get(chave)
      if (a === undefined) {
        a = arestas.length
        indiceAresta.set(chave, a)
        arestas.push({ o: o.i, d: d.i, fraude: o.ehLaranja || d.ehLaranja })
      }
      if (d.ehLaranja && !o.ehLaranja) o.vitima = true
    }
    eventos.push({ t, o: o.i, d: d ? d.i : -1, a, valor: Number(e.valor), saque: !d, fraude: o.ehLaranja || !!d?.ehLaranja })
    o.primeiro = Math.min(o.primeiro, t)
    if (d) d.primeiro = Math.min(d.primeiro, t)
  }
  eventos.sort((x, y) => x.t - y.t)

  const n = eventos.length
  const tempos = new Float64Array(n)
  const pixAcum = new Uint32Array(n + 1)
  const volumeAcum = new Float64Array(n + 1)
  const fraudeAcum = new Float64Array(n + 1)
  const porNo = nos.map(() => [])
  const eventosFraude = []
  eventos.forEach((e, k) => {
    tempos[k] = e.t
    pixAcum[k + 1] = pixAcum[k] + (e.saque ? 0 : 1)
    volumeAcum[k + 1] = volumeAcum[k] + (e.saque ? 0 : e.valor)
    fraudeAcum[k + 1] = fraudeAcum[k] + (e.fraude ? e.valor : 0)
    porNo[e.o].push(k)
    if (e.d >= 0) porNo[e.d].push(k)
    if (e.fraude) eventosFraude.push(e)
  })

  const redes = montarRedes(nos, arestas)
  calcularLayout(nos, arestas, redes)
  for (const r of redes) {
    const membros = r.membros.map((i) => nos[i])
    r.cx = membros.reduce((s, m) => s + m.x, 0) / membros.length
    r.topo = Math.min(...membros.map((m) => m.y))
  }

  const laranjas = nos.filter((x) => x.ehLaranja)
  return {
    nos,
    arestas,
    eventos,
    tempos,
    pixAcum,
    volumeAcum,
    fraudeAcum,
    porNo,
    eventosFraude,
    temposFraude: Float64Array.from(eventosFraude, (e) => e.t),
    inicioLaranjas: Float64Array.from(laranjas.map((x) => x.primeiro).filter(Number.isFinite)).sort(),
    totalLaranjas: laranjas.length,
    redes,
    redePorNumero: new Map(redes.map((r) => [r.rede, r])),
    inicio: n ? tempos[0] : 0,
    fim: n ? tempos[n - 1] : 0,
  }
}

/** Agrupa as contas de cada esquema de fraude e dá um nome curto a cada um ("Funil 1", "Ciclo 2"…). */
function montarRedes(nos, arestas) {
  const grupos = new Map()
  for (const n of nos) {
    if (n.rede == null) continue
    if (!grupos.has(n.rede)) grupos.set(n.rede, { rede: n.rede, cenario: n.cenario, membros: [], inicio: Infinity })
    const g = grupos.get(n.rede)
    g.membros.push(n.i)
    g.inicio = Math.min(g.inicio, n.primeiro)
  }
  const contagem = {}
  const redes = [...grupos.values()].sort((a, b) => a.rede - b.rede)
  for (const r of redes) {
    contagem[r.cenario] = (contagem[r.cenario] ?? 0) + 1
    r.nome = `${CENARIOS[r.cenario]?.texto ?? r.cenario} ${contagem[r.cenario]}`
    const membros = new Set(r.membros)
    r.arestas = arestas.flatMap((a, k) => (membros.has(a.o) && membros.has(a.d) ? [k] : []))
  }
  return redes
}

/**
 * Contas legítimas formam uma nuvem no centro; cada esquema de fraude fica numa "ilha" em volta, presa a uma
 * âncora própria. O layout é calculado uma vez, antes da reprodução: a rede não fica se mexendo durante o replay.
 */
function calcularLayout(nos, arestas, redes) {
  const legitimos = nos.filter((n) => n.rede == null).length
  const raio = 80 + Math.sqrt(legitimos) * 17
  const ancoras = new Map(
    redes.map((r, k) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(redes.length, 1)
      return [r.rede, { x: Math.cos(ang) * raio, y: Math.sin(ang) * raio }]
    }),
  )
  const pontos = nos.map((n, k) => {
    const a = ancoras.get(n.rede)
    const fraude = n.rede != null
    return {
      index: k,
      fraude,
      ax: a?.x ?? 0,
      ay: a?.y ?? 0,
      // Partir perto da âncora faz o layout convergir em poucas iterações
      ...(fraude ? { x: a.x + ((k % 7) - 3) * 5, y: a.y + ((k % 5) - 2) * 5 } : {}),
    }
  })
  const ligacoes = arestas
    .filter((a) => nos[a.o].rede != null && nos[a.o].rede === nos[a.d].rede)
    .map((a) => ({ source: a.o, target: a.d }))

  const simulacao = forceSimulation(pontos)
    .force('carga', forceManyBody().strength((p) => (p.fraude ? -45 : -14)).distanceMax(170))
    .force('x', forceX((p) => p.ax).strength((p) => (p.fraude ? 0.35 : 0.05)))
    .force('y', forceY((p) => p.ay).strength((p) => (p.fraude ? 0.35 : 0.05)))
    .force('ligacoes', forceLink(ligacoes).distance(30).strength(0.7))
    .force('colisao', forceCollide(6))
    .stop()
  for (let k = 0; k < 300; k++) simulacao.tick()
  pontos.forEach((p) => {
    nos[p.index].x = p.x
    nos[p.index].y = p.y
  })
}

export function dataHoraCurta(ms) {
  return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}
