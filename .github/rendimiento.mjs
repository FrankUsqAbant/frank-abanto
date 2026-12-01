// Mide la carga y la fluidez del scroll, apagando una pieza a la vez para saber cuál frena. Uso: URL=... node rendimiento.mjs
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const URL = (process.env.URL || 'https://frank-abanto.pages.dev/').replace(/\/?$/, '/');
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const rep = []; const log = (s) => { rep.push(s); console.log(s); };
const VARIANTES = {
  'tal cual': '',
  'sin grano (body::after)': 'body::after{display:none!important}',
  'sin seda': '#seda{display:none!important}',
  'sin hilo (#hilo)': '#hilo{display:none!important}',
};
async function medir(nombre, css, opts, cpu) {
  const ctx = await nav.newContext(opts);
  await ctx.addInitScript(() => { try { sessionStorage.setItem('telon', '1'); } catch (e) {} });   // sin telón: medimos el scroll
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  if (cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.goto(URL + (nombre === 'sin seda' ? '?sinseda' : ''), { waitUntil: 'networkidle' });
  if (css) await p.addStyleTag({ content: css });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const fin = document.documentElement.scrollHeight - innerHeight, tiempos = []; let ant = performance.now();
    const t0 = ant, dur = 9000;
    await new Promise((ok) => { (function cuadro(a) {
      tiempos.push(a - ant); ant = a; const q = Math.min(1, (a - t0) / dur);
      window.scrollTo(0, fin * q); q < 1 ? requestAnimationFrame(cuadro) : ok(); })(performance.now()); });
    tiempos.shift(); tiempos.sort((x, y) => x - y);
    const prom = tiempos.reduce((s, x) => s + x, 0) / tiempos.length;
    return { fps: Math.round(1000 / prom), lentos: Math.round(100 * tiempos.filter((x) => x > 33.4).length / tiempos.length), p95: Math.round(tiempos[Math.floor(tiempos.length * .95)]), peor: Math.round(tiempos.at(-1)) };
  });
  await ctx.close(); return r;
}
for (const [disp, opts, cpu] of process.env.SOLO_CARGA ? [] : [['móvil (CPU x4)', { ...devices['iPhone 13'] }, 4], ['escritorio', { viewport: { width: 1440, height: 900 } }, 0]]) {
  log(`== SCROLL · ${disp} · cuadros por segundo · % de cuadros lentos (>33 ms) · p95 · peor`);
  for (const [n, css] of Object.entries(VARIANTES)) { const r = await medir(n, css, opts, cpu); log(`  ${n.padEnd(26)} ${String(r.fps).padStart(3)} fps · ${String(r.lentos).padStart(3)}% lentos · p95 ${r.p95} ms · peor ${r.peor} ms`); }
}
// carga en un celular con 4G regular: cuándo se ve el contenido (telón incluido, primera visita)
log('== CARGA · móvil · 4G (1,6 Mbps, 150 ms) · CPU x4 · primera visita');
for (let i = 1; i <= 3; i++) {
  const ctx = await nav.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => { window.__lt = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__lt += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true });
    window.__lcp = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    window.__telon = 0; const mo = new MutationObserver(() => { const t = document.getElementById('telon'); if (t && t.classList.contains('fuera') && !window.__telon) window.__telon = performance.now(); });
    document.addEventListener('DOMContentLoaded', () => mo.observe(document.getElementById('telon'), { attributes: true })); });
  await p.goto(URL, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(6000);
  const m = await p.evaluate(() => ({ fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0), lcp: Math.round(window.__lcp), telon: Math.round(window.__telon), bloqueo: Math.round(window.__lt),
    js: Math.round(performance.getEntriesByType('resource').filter((r) => r.initiatorType === 'script').reduce((s, r) => s + r.transferSize, 0) / 1024),
    html: Math.round(performance.getEntriesByType('navigation')[0].transferSize / 1024), total: Math.round((performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0) + performance.getEntriesByType('navigation')[0].transferSize) / 1024) }));
  log(`  corrida ${i}: primer pintado ${m.fcp} ms · telón se levanta ${m.telon} ms (+0,6 s de animación) · contenido principal ${m.lcp} ms · bloqueo ${m.bloqueo} ms · HTML ${m.html} KB · total ${m.total} KB`);
  await ctx.close();
}
await nav.close(); fs.writeFileSync('out/rendimiento.txt', rep.join('\n'));
