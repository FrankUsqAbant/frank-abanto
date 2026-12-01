// ¿El filtro antibots (Turnstile) entrega su pase en un navegador real? Sitio publicado, sin marca de prueba.
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = (process.env.URL || 'https://frank-abanto.pages.dev/').replace(/\/?$/, '/');
if (!/^https:\/\/frank-abanto\.pages\.dev\//.test(URL)) { fs.writeFileSync('out/turnstile.txt', 'filtro antibots: solo se prueba en el dominio real (en enlaces de prueba Cloudflare lo rechaza a propósito)'); process.exit(0); }
const nav = await chromium.launch(); const lineas = [];
for (const [nombre, opts] of [['escritorio', { viewport: { width: 1366, height: 800 } }], ['movil', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const ctx = await nav.newContext(opts); const p = await ctx.newPage(); const err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  await p.locator('[data-recep]:visible').first().click();
  let token = '';
  for (let i = 0; i < 20 && !token; i++) { await p.waitForTimeout(1000); token = await p.evaluate(() => document.querySelector('#tsCaja input[name="cf-turnstile-response"]')?.value || ''); }
  const visible = await p.evaluate(() => { const c = document.getElementById('tsCaja'); return c ? Math.round(c.getBoundingClientRect().height) : -1; });
  const iframe = visible > 20 ? 1 : 0;   // Cloudflare dibuja el filtro en una zona cerrada: se mide la altura de su caja
  lineas.push(`${nombre}: filtro ${iframe ? 'cargó sin error' : 'NO cargó'}${token ? ' · pase automático' : ' · a robots de prueba les pide la casilla (normal)'}${err.length ? ' · ERRORES ' + err.join(' | ') : ''}`);
  await p.locator('#recep').scrollIntoViewIfNeeded(); await p.screenshot({ path: `out/turnstile-${nombre}.png` });
  await ctx.close();
}
await nav.close();
fs.writeFileSync('out/turnstile.txt', lineas.join('\n')); console.log(lineas.join('\n'));
