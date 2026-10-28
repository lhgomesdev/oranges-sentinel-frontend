import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'

// Tokens do design (Figma Make): vermelho/branco, status só em verde/âmbar/vermelho.
const claro = {
  dark: false,
  colors: {
    primary: '#D7193A',
    'primary-darken-1': '#9E1028',
    secondary: '#6B6B76',
    background: '#F6F6F8',
    surface: '#FFFFFF',
    'on-background': '#1C1C22',
    'on-surface': '#1C1C22',
    success: '#1F9D55',
    warning: '#E8A317',
    error: '#D7193A',
    info: '#597BA5',
    rose: '#FDECEF',
  },
}

// Opção de acessibilidade do design: tela em preto e branco.
const pretoBranco = {
  dark: false,
  colors: {
    primary: '#111111',
    'primary-darken-1': '#000000',
    secondary: '#555555',
    background: '#F2F2F2',
    surface: '#FFFFFF',
    'on-background': '#111111',
    'on-surface': '#111111',
    success: '#111111',
    warning: '#555555',
    error: '#111111',
    info: '#333333',
    rose: '#EEEEEE',
  },
}

export default createVuetify({
  theme: { defaultTheme: 'claro', themes: { claro, pretoBranco } },
  defaults: {
    VBtn: { rounded: 'lg', class: 'text-none font-weight-bold' },
    VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VCard: { rounded: 'xl', elevation: 0 },
  },
})
