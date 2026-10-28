import { bancoApi } from './api'

export default {
  contas: () => bancoApi.get('/api/contas').then((r) => r.data),
  abrirConta: (tipo = 'CORRENTE') => bancoApi.post('/api/contas', { tipo }).then((r) => r.data),
  extrato: (contaId, params = {}) => bancoApi.get(`/api/contas/${contaId}/extrato`, { params }).then((r) => r.data),
  depositar: (contaId, dados) => bancoApi.post(`/api/contas/${contaId}/deposito`, dados).then((r) => r.data),
  sacar: (contaId, dados) => bancoApi.post(`/api/contas/${contaId}/saque`, dados).then((r) => r.data),
  chaves: (contaId) => bancoApi.get(`/api/contas/${contaId}/chaves-pix`).then((r) => r.data),
  criarChave: (contaId, dados) => bancoApi.post(`/api/contas/${contaId}/chaves-pix`, dados).then((r) => r.data),
  excluirChave: (contaId, chaveId) => bancoApi.delete(`/api/contas/${contaId}/chaves-pix/${chaveId}`),
  // A Idempotency-Key evita um Pix duplicado se o clique for repetido ou a resposta se perder.
  pix: (dados, chaveIdempotencia) =>
    bancoApi.post('/api/pix', dados, { headers: { 'Idempotency-Key': chaveIdempotencia } }).then((r) => r.data),
}
