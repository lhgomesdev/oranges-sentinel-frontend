# OrangeSentinel Frontend

Interface web do OrangeSentinel (banco digital simulado com motor antifraude para detectar contas laranja), feita em
**Vue 3** (Options API), **Vuetify**, **Vite** e **Axios**, em JavaScript puro.

| Serviço | Responsabilidade | Repositório |
|---|---|---|
| auth | Usuários, login, JWT | `oranges-sentinel-auth` |
| banco | Contas, chaves Pix, Pix, extrato | `oranges-sentinel` |
| motor | Antifraude, alertas, simulador | `oranges-sentinel-motor` |
| **frontend** (este) | Interface | `oranges-sentinel-frontend` |

## Estado

Pronto: tema (vermelho/branco e modo "Preto e branco" de acessibilidade), login e cadastro, rotas protegidas por
perfil e as duas áreas logadas:

- **Cliente** (`/app`): início com saldo e extrato recente, depósito e saque, Pix em 3 passos (estados concluído,
  retido e recusado), chaves Pix e extrato paginado.
- **Analista e admin** (`/analista`): dashboard, ranking de risco, detalhe da conta (motivos, fatores do score e grafo),
  alertas com decisão (confirmar fraude ou falso positivo), ciclos e, só para admin, parâmetros do modelo e simulador
  com a avaliação de precisão/recall.

Fora do design por falta de endpoint: troca entre várias contas, limite Pix diário e prévia do destinatário.

## Rodando

```bash
cp .env.example .env   # ajuste VITE_AUTH_URL, VITE_BANCO_URL e VITE_MOTOR_URL
npm install
npm run dev            # http://localhost:5173
npm run build          # gera dist/
```

Os serviços de backend precisam liberar a origem do frontend em `CORS_ORIGINS`.

## Deploy (Render, Static Site)

- Build: `npm run build`; pasta publicada: `dist`.
- Regra de rewrite `/* → /index.html` (Vue Router em modo history).
- Variáveis de build: `VITE_AUTH_URL`, `VITE_BANCO_URL` e `VITE_MOTOR_URL` (URLs públicas dos três serviços).
- Em `src/services/api.js` há uma instância Axios por serviço (`authApi`, `bancoApi`, `motorApi`), todas com o JWT.
