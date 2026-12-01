// Graba el probador en un celular: escribir el nombre, coser, y fotos seguidas. Busca qué elementos cambian una y otra vez.
// Uso: URL=https://frank-abanto.pages.dev/ node .github/parpadeo.mjs   -> out/parpadeo/*.png, out/parpadeo-video/*.webm, consola
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const URL = process.env.URL || 'https://frank-abanto.pages.dev/';
fs.mkdirSync('out/parpadeo', { recursive: true });
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices['Pixel 7'], recordVideo: { dir: 'out/parpadeo-video', size: { width: 412, height: 839 } } });
const pag = await ctx.newPage();
pag.on('console', (m) => { if (m.type() === 'error') console.log('consola:', m.text().slice(0, 160)); });
// vigía: qué elementos cambian de clase/estilo/hidden/tamaño, y cuántas veces se borra un canvas (cambiar width lo borra)
await pag.addInitScript(() => {
  window.__cambios = {}; window.__lienzos = {};
  const nombre = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
  new MutationObserver((ls) => { for (const m of ls) if (m.type === 'attributes' && m.target.nodeType === 1) { const k = nombre(m.target) + ' [' + m.attributeName + ']'; window.__cambios[k] = (window.__cambios[k] || 0) + 1; } })
    .observe(document, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden', 'data-bordado'] });
  const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
  Object.defineProperty(HTMLCanvasElement.prototype, 'width', { get() { return d.get.call(this); }, set(v) { const k = nombre(this); window.__lienzos[k] = (window.__lienzos[k] || 0) + 1; d.set.call(this, v); } });
});
await pag.goto(URL, { waitUntil: 'load' });
await pag.waitForTimeout(3500);
await pag.locator('#neg').scrollIntoViewIfNeeded(); await pag.waitForTimeout(1200);
await pag.evaluate(() => { window.__cambios = {}; window.__lienzos = {}; });
let i = 0; const foto = async (etq) => pag.screenshot({ path: `out/parpadeo/${String(i++).padStart(3, '0')}-${etq}.png` });
await foto('antes');
await pag.locator('#neg').tap(); await pag.waitForTimeout(400); await foto('foco');
await pag.locator('#neg').pressSequentially('Panadería Luna', { delay: 90 }); await foto('escrito');
const antesTap = await pag.evaluate(() => ({ cambios: { ...window.__cambios }, lienzos: { ...window.__lienzos } }));
await pag.locator('#coser').tap();
const t0 = Date.now(); while (Date.now() - t0 < 7000) await foto('t' + (Date.now() - t0));
const despues = await pag.evaluate(() => ({ cambios: window.__cambios, lienzos: window.__lienzos, y: scrollY }));
const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => `    ${String(v).padStart(4)}  ${k}`).join('\n');
console.log('== mientras escribe (antes de Coser):\n' + top(antesTap.cambios) + '\n  lienzos borrados: ' + JSON.stringify(antesTap.lienzos));
console.log('== al coser (7 s):\n' + top(despues.cambios) + '\n  lienzos borrados: ' + JSON.stringify(despues.lienzos) + '\n  scrollY final: ' + despues.y);
await ctx.close(); await nav.close();
