<template>
  <div class="linha">
    <div class="botoes">
      <v-btn
        :icon="tocando ? 'mdi-pause' : 'mdi-play'"
        color="primary"
        size="small"
        :aria-label="tocando ? 'Pausar' : 'Reproduzir'"
        @click="$emit('alternar')"
      />
      <v-btn icon="mdi-restart" variant="text" size="small" aria-label="Voltar ao início" @click="$emit('buscar', inicio)" />
    </div>

    <div class="trilha">
      <div class="instante">
        <b>{{ dataHoraCurta(tempo) }}</b>
        <span>{{ diaAtual }} de {{ totalDias }} dias</span>
      </div>
      <div class="barra">
        <input
          type="range"
          :min="inicio"
          :max="fim"
          :step="60000"
          :value="tempo"
          aria-label="Instante da reprodução"
          :aria-valuetext="dataHoraCurta(tempo)"
          @input="$emit('buscar', Number($event.target.value))"
        />
        <!-- Início de cada esquema de fraude: clique para pular até ele -->
        <button
          v-for="m in marcadoresPosicionados"
          :key="m.rede"
          class="marcador"
          :style="{ left: `${m.posicao}%` }"
          :title="`${m.nome} começa em ${dataHoraCurta(m.inicio)}`"
          :aria-label="`Pular para ${m.nome}`"
          @click="$emit('buscar', Math.max(inicio, m.inicio - 30 * 60000))"
        />
      </div>
    </div>

    <v-btn-toggle
      :model-value="velocidade"
      mandatory
      density="compact"
      variant="outlined"
      divided
      color="primary"
      class="velocidades"
      aria-label="Velocidade da reprodução"
      @update:model-value="$emit('update:velocidade', $event)"
    >
      <v-btn v-for="v in velocidades" :key="v.chave" :value="v.chave" size="small">{{ v.texto }}</v-btn>
    </v-btn-toggle>
  </div>
</template>

<script>
import { dataHoraCurta } from '../../utils/redeSimulacao'

const DIA_MS = 86400000

export default {
  name: 'LinhaDoTempo',
  props: {
    tempo: { type: Number, required: true },
    inicio: { type: Number, required: true },
    fim: { type: Number, required: true },
    tocando: { type: Boolean, default: false },
    velocidade: { type: String, required: true },
    velocidades: { type: Array, required: true },
    // [{ rede, nome, inicio }]
    marcadores: { type: Array, default: () => [] },
  },
  emits: ['alternar', 'buscar', 'update:velocidade'],
  computed: {
    totalDias() {
      return Math.max(1, Math.ceil((this.fim - this.inicio) / DIA_MS))
    },
    diaAtual() {
      return Math.min(this.totalDias, Math.floor((this.tempo - this.inicio) / DIA_MS) + 1)
    },
    marcadoresPosicionados() {
      const total = Math.max(this.fim - this.inicio, 1)
      return this.marcadores
        .filter((m) => Number.isFinite(m.inicio))
        .map((m) => ({ ...m, posicao: ((m.inicio - this.inicio) / total) * 100 }))
    },
  },
  methods: { dataHoraCurta },
}
</script>

<style scoped>
.linha { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.botoes { display: flex; align-items: center; gap: 4px; }
.trilha { flex: 1; min-width: 220px; display: flex; flex-direction: column; gap: 2px; }
.instante { display: flex; justify-content: space-between; font-size: 0.75rem; }
.instante span { color: rgb(var(--v-theme-secondary)); }
.barra { position: relative; height: 26px; display: flex; align-items: center; }
.barra input { width: 100%; accent-color: rgb(var(--v-theme-primary)); cursor: pointer; }
.marcador {
  position: absolute; top: 0; width: 8px; height: 8px; margin-left: -4px; padding: 0; border: none; border-radius: 2px;
  transform: rotate(45deg); background: rgb(var(--v-theme-primary)); cursor: pointer;
}
.marcador:hover, .marcador:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
@media (max-width: 700px) { .velocidades { width: 100%; } .velocidades .v-btn { flex: 1; } }
</style>
