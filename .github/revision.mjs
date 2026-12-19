// segunda pasada tras correcciones
// Revisión de la página /nfc (y de lo que tocó la rama): tamaños, animación, movimiento reducido, preguntas, 4G lento, Lighthouse, accesibilidad, Sofía con saludo NFC y rapidez de /tarjeta.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const BASE = (process.env.URL || 'https://frank-abanto.pages.dev/').replace(/\/?$/, '/');
const NFC = BASE + 'nfc';
const rep = []; const log = (s) => { rep.push(s); console.log(s); };
const nav = await chromium.launch();
const guardar = () => fs.writeFileSync('out/revision.txt', rep.join('\n') + '\n');

try {
  // 1) tamaños: desborde, objetivos táctiles, errores, CSP y estado final de la animación
  log('== /nfc EN 8 TAMAÑOS ==');
  const tam = [[320, 568, true], [360, 740, true], [390, 844, true], [412, 915, true], [768, 1024, true], [1024, 768, false], [1366, 768, false], [1920, 1080, false]];
  for (const [w, h, tactil] of tam) {
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: tactil, isMobile: tactil && w < 900 });
    const p = await ctx.newPage(); const err = [];
    p.on('pageerror', (e) => err.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 140)); });
    await p.goto(NFC, { waitUntil: 'networkidle' }); await p.waitForTimeout(5500);
    if ([390, 1366].includes(w)) {
      await p.screenshot({ path: `out/nfc-${w}-portada.png` });
      await p.screenshot({ path: `out/nfc-${w}-completa.png`, fullPage: true });
    }
    const d = await p.evaluate((tactil) => {
      const ancho = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const chicos = tactil ? [...document.querySelectorAll('a,button,summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 44 || r.width < 44); })
        .map((e) => (e.textContent || e.tagName).trim().slice(0, 24)) : [];
      const fuera = [...document.querySelectorAll('h1,h2,h3,p,a,summary,.cel')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); })
        .map((e) => (e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 18));
      const esc = document.getElementById('escena');
      return { ancho, chicos, fuera, clases: esc.className, estrellas: document.querySelectorAll('#estrellas .on').length };
    }, tactil);
    log(`${w}x${h}: desborde ${d.ancho}px · objetivos<44: ${d.chicos.length} ${JSON.stringify(d.chicos.slice(0, 5))} · fuera: ${JSON.stringify(d.fuera)} · animación «${d.clases}» estrellas ${d.estrellas}/5${err.length ? ' · ERRORES ' + JSON.stringify(err.slice(0, 3)) : ''}`);
    await ctx.close();
  }

  // 2) movimiento reducido: se ve el estado final sin animar
  { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); await p.goto(NFC, { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({ c: document.getElementById('escena').className, e: document.querySelectorAll('#estrellas .on').length }));
    log(`== MOVIMIENTO REDUCIDO == «${r.c}» estrellas ${r.e}/5 (a los 0,4 s)`); await ctx.close(); }

  // 3) preguntas frecuentes con teclado
  { const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage();
    await p.goto(NFC, { waitUntil: 'networkidle' });
    await p.locator('summary').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const abierta = await p.evaluate(() => document.querySelector('details').open);
    log(`== PREGUNTAS == se abre con Enter: ${abierta} · total ${await p.locator('details').count()}`); await ctx.close(); }

  // 4) accesibilidad
  { const ctx = await nav.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage();
    await p.goto(NFC, { waitUntil: 'networkidle' }); await p.waitForTimeout(5000);
    const a = await new AxeBuilder({ page: p }).analyze();
    log(`== ACCESIBILIDAD (axe) == ${a.violations.length} problemas ${JSON.stringify(a.violations.map((v) => v.id + '×' + v.nodes.length))}`); await ctx.close(); }

  // 5) celular con 4G lento y CPU lenta: primera pintura, mayor pintura y peso
  log('== CELULAR 4G LENTO (1,6 Mbps, 150 ms, CPU x4) ==');
  for (const ruta of ['nfc', 'tarjeta', '']) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
    const t0 = Date.now(); await p.goto(BASE + ruta, { waitUntil: 'load', timeout: 60000 }); const carga = Date.now() - t0;
    await p.waitForTimeout(2500);
    const m = await p.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0, lcp: window.__lcp }));
    log(`/${ruta}: primera pintura ${(m.fcp / 1000).toFixed(2)} s · mayor pintura ${(m.lcp / 1000).toFixed(2)} s · carga completa ${(carga / 1000).toFixed(2)} s · ${Math.round(bytes / 1024)} KB`);
    await ctx.close();
  }

  // 6) Sofía abre con el saludo de NFC desde /#sofia-nfc
  { const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(BASE + '#sofia-nfc', { waitUntil: 'load' }); await p.waitForTimeout(4000);
    const r = await p.evaluate(() => { const rc = document.getElementById('recep'); return { visible: !!rc && rc.getBoundingClientRect().height > 0, nfc: (rc?.innerText || '').includes('tarjetas NFC'), foco: document.activeElement?.id }; });
    await p.screenshot({ path: 'out/sofia-nfc-390.png' });
    log(`== SOFÍA DESDE /nfc == abierta ${r.visible} · saludo NFC ${r.nfc} · foco en «${r.foco}»`); await ctx.close(); }

  // 7) rapidez del servidor para /tarjeta (esta rama ya no consulta n8n) frente a producción
  log('== RESPUESTA DEL SERVIDOR /tarjeta (5 pedidos, mediana) ==');
  for (const base of [BASE, 'https://frank-abanto.pages.dev/']) {
    const t = [];
    for (let i = 0; i < 5; i++) { const a = performance.now(); const r = await fetch(base + 'tarjeta?x=' + i, { redirect: 'manual' }); await r.arrayBuffer(); t.push(performance.now() - a); }
    t.sort((x, y) => x - y); log(`${base}tarjeta: ${Math.round(t[2])} ms`);
  }

  // 8) Lighthouse de /nfc (celular)
  try {
    process.env.CHROME_PATH = chromium.executablePath();
    execSync(`npx lighthouse "${NFC}" --quiet --output=json --output-path=out/lh-nfc.json --chrome-flags="--headless=new --no-sandbox"`, { stdio: 'ignore', timeout: 180000 });
    const j = JSON.parse(fs.readFileSync('out/lh-nfc.json', 'utf8')); const c = j.categories, a = j.audits;
    log(`== LIGHTHOUSE /nfc celular == rendimiento ${Math.round(c.performance.score * 100)} · accesibilidad ${Math.round(c.accessibility.score * 100)} · buenas prácticas ${Math.round(c['best-practices'].score * 100)} · SEO ${Math.round(c.seo.score * 100)} · LCP ${a['largest-contentful-paint'].displayValue} · bloqueo ${a['total-blocking-time'].displayValue} · CLS ${a['cumulative-layout-shift'].displayValue}`);
  } catch (e) { log('Lighthouse falló: ' + String(e).slice(0, 160)); }
} catch (e) { log('ERROR GENERAL: ' + String(e).slice(0, 300)); }
guardar(); await nav.close();
