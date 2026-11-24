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

// Tema escuro: o vermelho clareia um pouco para manter o contraste sobre o fundo escuro.
const escuro = {
  dark: true,
  colors: {
    primary: '#EF4A68',
    'primary-darken-1': '#B8142F',
    secondary: '#A3A3AE',
    background: '#121216',
    surface: '#1C1C22',
    'on-background': '#ECECF1',
    'on-surface': '#ECECF1',
    success: '#3DBE7A',
    warning: '#F0B63A',
    error: '#EF4A68',
    info: '#7FA0C9',
    rose: '#3A1B24',
  },
}

// Alto contraste (acessibilidade): fundo preto, texto branco e destaque amarelo. Todas as cores passam de 7:1
// sobre o preto (WCAG AAA); sem texto cinza, sem transparências nos textos, bordas sempre visíveis.
// Os estados continuam distinguíveis pela cor e também por ícone e texto, que não dependem dela.
const altoContraste = {
  dark: true,
  colors: {
    primary: '#FFFF00',
    'primary-darken-1': '#FFFF00',
    secondary: '#FFFFFF',
    background: '#000000',
    surface: '#000000',
    'on-background': '#FFFFFF',
    'on-surface': '#FFFFFF',
    success: '#3DFF8A',
    warning: '#FFB000',
    error: '#FF7A7A',
    info: '#7FDBFF',
    rose: '#000000',
  },
  variables: {
    'border-color': '#FFFFFF',
    'border-opacity': 1,
    'high-emphasis-opacity': 1,
    'medium-emphasis-opacity': 1,
    'disabled-opacity': 0.7,
  },
}

export default createVuetify({
  theme: { defaultTheme: 'claro', themes: { claro, escuro, altoContraste } },
  defaults: {
    VBtn: { rounded: 'lg', class: 'text-none font-weight-bold' },
    VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VCard: { rounded: 'xl', elevation: 0 },
  },
})
