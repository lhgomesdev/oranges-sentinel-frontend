import { motorApi } from './api'

const dados = (r) => r.data

export default {
  ranking: (params) => motorApi.get('/api/fraude/contas', { params }).then(dados),
  conta: (id) => motorApi.get(`/api/fraude/contas/${id}`).then(dados),
  grafo: (id, profundidade = 2) => motorApi.get(`/api/fraude/contas/${id}/grafo`, { params: { profundidade } }).then(dados),
  ciclos: () => motorApi.get('/api/fraude/ciclos').then(dados),
  analises: (params) => motorApi.get('/api/fraude/analises', { params }).then(dados),
  executarAnalise: () => motorApi.post('/api/fraude/analises').then(dados),
  alertas: (params) => motorApi.get('/api/fraude/alertas', { params }).then(dados),
  resolverAlerta: (id, corpo) => motorApi.patch(`/api/fraude/alertas/${id}`, corpo).then(dados),
  // Leitura liberada para analista e admin; a alteração continua só para admin
  parametros: () => motorApi.get('/api/fraude/parametros-risco').then(dados),
  salvarParametros: (corpo) => motorApi.put('/api/admin/parametros-risco', corpo).then(dados),
  simular: (corpo) => motorApi.post('/api/admin/simulacao', corpo ?? {}).then(dados),
  limparSimulacao: () => motorApi.delete('/api/admin/simulacao').then(dados),
  avaliacao: () => motorApi.get('/api/admin/simulacao/avaliacao').then(dados),
  redeSimulacao: () => motorApi.get('/api/admin/simulacao/rede').then(dados),
}
