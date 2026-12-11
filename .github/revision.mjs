// Revisión de diseño: capturas de página completa en 8 tamaños (en hojas de tiras) + detalles medidos.
// Salida: out/rev-<tamaño>.jpg (hoja), out/rev-<tamaño>-sec-<n>.jpg (secciones a tamaño real en 375 y 1440), out/revision.txt
import { chromium, devices } from 'playwright';
import sharp from 'sharp';
import fs from 'fs';
const URL = process.env.URL || 'https://frank-abanto.pages.dev/';
const out = []; const log = (s) => { out.push(s); console.log(s); };
const tam = [
  ['320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['375', { ...devices['iPhone 13 mini'], viewport: { width: 375, height: 812 } }],
  ['414', { viewport: { width: 414, height: 896 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['movil-horizontal', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['768', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['1024', { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 }],
  ['1440', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
  ['1920', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

// hoja: corta la página completa en tiras y las pone lado a lado
async function hoja(png, nombre, anchoCss, altoTira) {
  const img = sharp(png); const { width, height } = await img.metadata();
  const esc = width / anchoCss, tira = Math.round(altoTira * esc), n = Math.ceil(height / tira);
  const piezas = [];
  for (let i = 0; i < n; i++) { const h = Math.min(tira, height - i * tira); piezas.push({ input: await sharp(png).extract({ left: 0, top: i * tira, width, height: h }).toBuffer(), left: i * (width + 20), top: 0 }); }
  const lienzo = sharp({ create: { width: n * (width + 20), height: tira, channels: 3, background: '#7a7a7a' } }).composite(piezas);
  const final = await lienzo.png().toBuffer();
  await sharp(final).resize({ width: Math.min(2400, n * (width + 20)) }).jpeg({ quality: 78 }).toFile(`out/rev-${nombre}.jpg`);
}

for (const [nombre, opts] of tam) {
  const ctx = await browser.newContext({ ...opts, locale: 'es-PE' });
  await ctx.addInitScript(() => { try { localStorage.setItem('sofia-prueba', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  const errores = []; page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
  // CLS con sus causas
  await page.evaluate(() => { window.__cls = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls.push({ v: e.value, s: (e.sources || []).map((s) => (s.node?.id || s.node?.className || s.node?.nodeName || '?').toString().slice(0, 30)) }); })).observe({ type: 'layout-shift', buffered: true }); });
  // coser una muestra y abrir a Sofía (estado más completo)
  await page.fill('#neg', 'Panadería Luna'); await page.check('input[name=tipo][value=web]', { force: true }); await page.click('#coser'); await page.waitForTimeout(9000);
  // recorrer para disparar apariciones
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 400) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(800); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(600);
  // detalles medidos
  const d = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, vis = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('.sr,[hidden],[aria-hidden=true]'); };
    const textos = [...document.querySelectorAll('h1,h2,h3,h4,p,li,a,button,label,span,small,figcaption,dd,dt')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const chicos = textos.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => `${parseFloat(getComputedStyle(e).fontSize).toFixed(1)}px "${e.textContent.trim().slice(0, 28)}"`);
    // huérfanas: última línea con una sola palabra en títulos y párrafos
    const huerf = [];
    for (const e of document.querySelectorAll('h1,h2,h3,p,.bajada')) {
      if (!vis(e) || e.closest('.sr')) continue; const words = e.textContent.trim().split(/\s+/); if (words.length < 4) continue;
      const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter((r) => r.width > 1);
      if (rs.length < 2) continue; const lineas = {}; rs.forEach((r) => { const k = Math.round(r.bottom / 4); lineas[k] = (lineas[k] || 0) + r.width; });
      const ks = Object.keys(lineas).map(Number).sort((a, b) => a - b); if (ks.length < 2) continue;
      const ult = lineas[ks[ks.length - 1]], ancho = e.getBoundingClientRect().width; const ultPal = words[words.length - 1];
      if (ult < ancho * .2 && ult < ultPal.length * parseFloat(getComputedStyle(e).fontSize) * .75) huerf.push(`"…${words.slice(-3).join(' ')}" (${e.tagName.toLowerCase()})`);
    }
    // imágenes borrosas
    const borrosas = [...document.images].filter((i) => vis(i) && i.complete && i.naturalWidth && i.naturalWidth < i.getBoundingClientRect().width * Math.min(devicePixelRatio, 2) * .85).map((i) => `${(i.currentSrc || i.src).split('/').pop()} ${i.naturalWidth}px para ${Math.round(i.getBoundingClientRect().width)}px x${devicePixelRatio}`);
    // textos que se salen de su caja o de la pantalla
    const cortados = textos.filter((e) => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis'); }).map((e) => `"${e.textContent.trim().slice(0, 28)}"`).slice(0, 8);
    // textos encimados (texto sobre texto, de bloques distintos)
    const cajas = textos.filter((e) => getComputedStyle(e).position !== 'fixed').map((e) => ({ e, r: e.getBoundingClientRect() })).map((o) => ({ ...o, top: o.r.top + scrollY }));
    const enc = [];
    for (let i = 0; i < cajas.length && enc.length < 8; i++) for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i], b = cajas[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.top + a.r.height, b.top + b.r.height) - Math.max(a.top, b.top);
      if (x > 6 && y > 6) { enc.push(`"${a.e.textContent.trim().slice(0, 20)}" × "${b.e.textContent.trim().slice(0, 20)}"`); break; }
    }
    const desborde = document.documentElement.scrollWidth - W;
    return { chicos: [...new Set(chicos)].slice(0, 12), huerf: [...new Set(huerf)].slice(0, 12), borrosas, cortados, enc, desborde, cls: window.__cls };
  });
  const cls = d.cls.reduce((s, e) => s + e.v, 0);
  log(`== ${nombre} == desborde ${d.desborde}px · CLS ${cls.toFixed(3)} ${d.cls.filter((e) => e.v > .005).map((e) => `${e.v.toFixed(3)}:${e.s.join('/')}`).join(' ')}`);
  log(`  letra < 12px: ${d.chicos.join(' | ') || '—'}`);
  log(`  palabra sola al final: ${d.huerf.join(' | ') || '—'}`);
  log(`  imágenes borrosas: ${d.borrosas.join(' | ') || '—'}`);
  log(`  textos cortados: ${d.cortados.join(' | ') || '—'}`);
  log(`  texto sobre texto: ${d.enc.join(' | ') || '—'}`);
  if (errores.length) log(`  ERRORES: ${errores.join(' | ')}`);
  // capturas
  const png = await page.screenshot({ fullPage: true, animations: 'disabled' });
  const w = opts.viewport.width; await hoja(png, nombre, w, w < 500 ? 1500 : w < 900 ? 1700 : 2000);
  if (nombre === '375' || nombre === '1440') {
    const secs = await page.evaluate(() => [...document.querySelectorAll('section, footer')].map((s) => { const r = s.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.height)]; }));
    let k = 0;
    for (const [top, h] of secs) {
      const esc = opts.deviceScaleFactor || 1, img = sharp(png), m = await img.metadata();
      const t = Math.round(top * esc), hh = Math.min(Math.round(Math.min(h, 1800) * esc), m.height - t); if (hh <= 0) continue;
      await sharp(png).extract({ left: 0, top: t, width: m.width, height: hh }).resize({ width: nombre === '375' ? 600 : 1300 }).jpeg({ quality: 80 }).toFile(`out/rev-${nombre}-sec-${++k}.jpg`);
    }
  }
  // estados: botón y enlace al pasar el cursor / foco con teclado (escritorio)
  if (nombre === '1440') {
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await page.screenshot({ path: 'out/rev-1440-foco.jpg', type: 'jpeg', quality: 80 });
  }
  await ctx.close();
}
// páginas secundarias
for (const [ruta, n] of [['privacidad', 'privacidad'], ['no-existe-xyz', '404']]) for (const [t, o] of [tam[1], tam[6]]) {
  const ctx = await browser.newContext(o); const page = await ctx.newPage();
  const base = URL.replace(/\/$/, ''); let r = await page.goto(`${base}/${ruta}`); if (r.status() === 404 && n === 'privacidad') r = await page.goto(`${base}/${ruta}.html`);
  if (n === '404' && r.status() !== 404) await page.goto(`${base}/404.html`);
  await page.waitForTimeout(800); const png = await page.screenshot({ fullPage: true });
  await sharp(png).resize({ width: t === '375' ? 500 : 1200 }).jpeg({ quality: 78 }).toFile(`out/rev-${n}-${t}.jpg`);
  log(`${n} ${t}: ${r.status()} · alto ${await page.evaluate(() => document.documentElement.scrollHeight)}px · desborde ${await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)}px`);
  await ctx.close();
}
fs.writeFileSync('out/revision.txt', out.join('\n'));
await browser.close();
