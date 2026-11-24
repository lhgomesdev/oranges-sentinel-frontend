<template>
  <div class="auth">
    <aside class="auth-marca">
      <LogoMarca claro />
      <div class="auth-mensagem">
        <div class="auth-escudo"><v-icon icon="mdi-shield-outline" size="32" aria-hidden="true" /></div>
        <p class="auth-slogan">Seu dinheiro protegido por inteligência antifraude</p>
        <p>Segurança que aprende, identifica e age para proteger cada movimentação sua.</p>
      </div>
    </aside>
    <main id="conteudo" class="auth-lado-form" tabindex="-1">
      <LogoMarca class="auth-logo-mobile" />
      <div class="auth-cartao">
        <slot />
      </div>
    </main>
  </div>
</template>

<script>
import LogoMarca from './LogoMarca.vue'

export default { name: 'AuthLayout', components: { LogoMarca } }
</script>

<style scoped>
.auth { min-height: calc(100vh - var(--altura-barra-a11y)); display: grid; grid-template-columns: 47% 53%; background: rgb(var(--v-theme-surface)); }
.auth-marca {
  position: relative; overflow: hidden; color: #fff; padding: 45px 58px;
  display: flex; flex-direction: column;
  background: linear-gradient(145deg, #d7193a, #9e1028);
}
.auth-marca::before, .auth-marca::after {
  content: ''; position: absolute; width: 420px; height: 420px; border-radius: 50%;
  border: 65px solid rgba(255, 255, 255, 0.055);
}
.auth-marca::before { right: -210px; top: -170px; }
.auth-marca::after { left: -190px; bottom: -270px; }
.auth-mensagem { position: relative; z-index: 1; max-width: 500px; margin: auto 0; }
.auth-escudo {
  width: 64px; height: 64px; border-radius: 18px; display: grid; place-items: center; margin-bottom: 28px;
  background: rgba(255, 255, 255, 0.13); border: 1px solid rgba(255, 255, 255, 0.2);
}
.auth-mensagem .auth-slogan { font-size: 2.5rem; opacity: 1; max-width: none; line-height: 1.13; letter-spacing: -0.04em; margin: 0 0 20px; font-weight: 500; }
.auth-mensagem p { font-size: 0.9375rem; line-height: 1.7; max-width: 420px; opacity: 0.8; }
.auth-lado-form { position: relative; display: grid; place-items: center; padding: 45px; }
.auth-cartao { width: min(400px, 100%); }
.auth-logo-mobile { display: none; position: absolute; top: 25px; left: 24px; }

@media (max-width: 900px) {
  .auth { grid-template-columns: 40% 60%; }
  .auth-marca { padding: 38px 30px; }
  .auth-mensagem .auth-slogan { font-size: 1.9375rem; }
}
@media (max-width: 600px) {
  .auth { display: block; }
  .auth-marca { display: none; }
  .auth-lado-form { min-height: calc(100vh - var(--altura-barra-a11y)); display: block; padding: 88px 24px 35px; }
  .auth-logo-mobile { display: flex; }
  .auth-cartao { margin: 18px auto 0; }
}
</style>
