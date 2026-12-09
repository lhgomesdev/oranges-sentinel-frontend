# OrangeSentinel Frontend

Interface web do OrangeSentinel (banco digital simulado com motor antifraude para detectar contas laranja), feita em
**Vue 3** (Options API), **Vuetify**, **Vite** e **Axios**, em JavaScript puro.

![Vue 3](https://img.shields.io/badge/Vue_3-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white) ![Vuetify](https://img.shields.io/badge/Vuetify-1867C0?style=flat-square&logo=vuetify&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) [![CI](https://github.com/lhgomesdev/oranges-sentinel-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/lhgomesdev/oranges-sentinel-frontend/actions/workflows/ci.yml)

**[▶ Ver a aplicação no ar](https://oranges-sentinel-frontend.onrender.com)** (o primeiro acesso pode levar ~3 min: os serviços hibernam no plano gratuito)

## O sistema

O OrangeSentinel é formado por quatro repositórios que funcionam em conjunto. Nenhum deles entrega o sistema
sozinho.

| Serviço | Responsabilidade | Repositório | Porta local |
|---|---|---|---|
| auth | Usuários, login, registro, emissão do JWT (RS256) e chaves públicas (JWKS) | [oranges-sentinel-auth](https://github.com/lhgomesdev/oranges-sentinel-auth) | 8081 |
| banco | Contas, chaves Pix, depósito, saque, Pix e extrato | [oranges-sentinel](https://github.com/cauaperin/oranges-sentinel) | 8080 |
| motor | Grafo, score de risco, alertas, parâmetros e simulador | [oranges-sentinel-motor](https://github.com/lhgomesdev/oranges-sentinel-motor) | 8082 |
| **frontend** (este) | Interface web em Vue.js | [oranges-sentinel-frontend](https://github.com/lhgomesdev/oranges-sentinel-frontend) | 5173 |

- **Aplicação no ar:** https://oranges-sentinel-frontend.onrender.com
- No plano gratuito do Render os serviços hibernam após 15 min sem uso e levam até cerca de 3 min para acordar.
  Abra o site e aguarde antes de demonstrar: se o motor não responder em 3 s, o banco aprova o Pix sem análise.
- **Para rodar tudo localmente**, comece pelo [passo a passo no repositório do banco](https://github.com/cauaperin/oranges-sentinel#executando-localmente).

## Em imagens

| Área do cliente | Comprovante do Pix |
|---|---|
| ![Início do cliente com saldo e extrato recente](docs/img/home-cliente.png) | ![Comprovante de Pix enviado](docs/img/comprovante-pix.png) |
| **Alertas do analista, com os motivos do score** | **Login** |
| ![Fila de alertas antifraude com score e motivos](docs/img/alertas.png) | ![Tela de login](docs/img/login.png) |

Com a barra de acessibilidade em alto contraste:

![Extrato em alto contraste](docs/img/alto-contraste.png)

## Estado

Pronto: login e cadastro, rotas protegidas por perfil, as duas áreas logadas e uma barra de acessibilidade
(tamanho do texto, alto contraste, modo escuro e atalhos de navegação por teclado). Ao abrir o site, o frontend
chama os três serviços para acordá-los e avisa enquanto não estão prontos.

- **Cliente** (`/app`): início com saldo e extrato recente, depósito e saque, Pix em 3 passos (estados concluído,
  retido e recusado), chaves Pix e extrato paginado.
- **Analista e admin** (`/analista`): dashboard, ranking de risco, detalhe da conta (motivos, fatores do score e
  grafo), alertas com decisão (confirmar fraude ou falso positivo), ciclos e parâmetros do modelo (somente leitura
  para o analista).
- **Só admin:** edição dos parâmetros, usuários e simulador, com a reprodução animada da rede e a avaliação de
  precisão/recall.

Fora do design por falta de endpoint: troca entre várias contas, limite Pix diário e prévia do destinatário.

## Rodando

```bash
cp .env.example .env   # ajuste VITE_AUTH_URL, VITE_BANCO_URL e VITE_MOTOR_URL
npm install
npm run dev            # http://localhost:5173
npm run build          # gera dist/
```

Os serviços de backend ([auth](https://github.com/lhgomesdev/oranges-sentinel-auth), [banco](https://github.com/cauaperin/oranges-sentinel) e [motor](https://github.com/lhgomesdev/oranges-sentinel-motor)) precisam estar
no ar e liberar a origem do frontend em `CORS_ORIGINS`.

## Deploy (Render, Static Site)

- Build: `npm run build`; pasta publicada: `dist`.
- Regra de rewrite `/* → /index.html` (Vue Router em modo history).
- Variáveis de build: `VITE_AUTH_URL`, `VITE_BANCO_URL` e `VITE_MOTOR_URL` (URLs públicas dos três serviços).
- Em `src/services/api.js` há uma instância Axios por serviço (`authApi`, `bancoApi`, `motorApi`), todas com o JWT.
