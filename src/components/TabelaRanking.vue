<template>
  <v-table class="tabela" hover>
    <thead>
      <tr>
        <th>Titular</th>
        <th>Agência / conta</th>
        <th class="score-col">Score de risco</th>
        <th>Classificação</th>
        <th>Status</th>
        <th>Análise</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="c in contas" :key="c.contaId" tabindex="0" @click="abrir(c)" @keydown.enter="abrir(c)">
        <td>
          <span class="pessoa"><v-avatar size="30" color="rose" class="text-primary">{{ iniciais(c.titular) }}</v-avatar>{{ c.titular }}</span>
        </td>
        <td>{{ c.agencia }} / {{ c.numero }}</td>
        <td class="score-col">
          <span v-if="c.score != null" class="score">
            <v-icon :icon="nivelScore(c.score).icone" :color="nivelScore(c.score).cor" size="16" aria-hidden="true" />
            <b>{{ c.score }}</b><span class="somente-leitor">, {{ nivelScore(c.score).texto }}</span>
            <v-progress-linear :model-value="c.score" :color="corScore(c.score)" height="6" rounded aria-hidden="true" />
          </span>
          <span v-else class="sem">—</span>
        </td>
        <td>
          <v-chip v-if="c.classificacao" :color="classificacaoRisco[c.classificacao].cor" :prepend-icon="classificacaoRisco[c.classificacao].icone" size="small" variant="tonal" label>
            {{ classificacaoRisco[c.classificacao].texto }}
          </v-chip>
        </td>
        <td>
          <v-chip :color="statusConta[c.status]?.cor" :prepend-icon="statusConta[c.status]?.icone" size="small" variant="tonal" label>{{ statusConta[c.status]?.texto ?? c.status }}</v-chip>
        </td>
        <td>{{ dataHora(c.analisadoEm) }}</td>
      </tr>
      <tr v-if="!contas.length">
        <td colspan="6" class="vazio">Nenhuma conta encontrada.</td>
      </tr>
    </tbody>
  </v-table>
</template>

<script>
import { classificacaoRisco, corScore, nivelScore, dataHora, iniciais, statusConta } from '../utils/formatar'

export default {
  name: 'TabelaRanking',
  props: { contas: { type: Array, required: true } },
  data: () => ({ classificacaoRisco, statusConta }),
  methods: {
    corScore,
    nivelScore,
    dataHora,
    iniciais,
    abrir(c) {
      this.$router.push(`/analista/contas/${c.contaId}`)
    },
  },
}
</script>

<style scoped>
.tabela { background: transparent; }
tbody tr { cursor: pointer; }
.pessoa { display: flex; align-items: center; gap: 10px; font-weight: 600; white-space: nowrap; }
.score-col { min-width: 150px; }
.score { display: flex; align-items: center; gap: 10px; }
.score b { width: 28px; }
.sem { color: rgb(var(--v-theme-secondary)); }
.vazio { text-align: center; padding: 28px; color: rgb(var(--v-theme-secondary)); }
</style>
