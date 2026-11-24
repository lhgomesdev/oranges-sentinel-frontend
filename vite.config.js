import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

// Com autoImport, o Vite só descobre cada componente do Vuetify quando uma tela que o usa é aberta pela primeira vez;
// aí ele pré-empacota a dependência e RECARREGA a página inteira no meio do uso (o clique "some"). Pré-empacotar todos
// na subida do servidor evita isso. Ao usar um componente novo do Vuetify, inclua a pasta dele aqui.
const componentesVuetify = [
  'VAlert', 'VApp', 'VAvatar', 'VBadge', 'VBtn',
  'VBtnToggle', 'VCard', 'VCheckbox', 'VChip', 'VDialog', 'VDivider', 'VForm', 'VIcon', 'VList',
  'VMain', 'VMenu', 'VPagination', 'VProgressCircular', 'VProgressLinear', 'VRadio', 'VRadioGroup', 'VSelect',
  'VSlider',
  'VSwitch', 'VTable', 'VTabs', 'VTextField', 'VTextarea',
]

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true })],
  optimizeDeps: {
    include: ['vuetify', ...componentesVuetify.map((c) => `vuetify/components/${c}`)],
  },
  server: { port: 5173 },
})
