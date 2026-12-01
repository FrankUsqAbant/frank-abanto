// ¿El dedo que hace scroll sobre el nombre cosido lo deshace (parpadeo)? Mide cuánto cambia el lienzo del nombre con y sin deslizar el dedo.
// Uso: URL=<sitio> ETQ=actual node .github/parpadeo2.mjs
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const URL = process.env.URL, ETQ = process.env.ETQ || 'sitio';
fs.mkdirSync('out/parpadeo2', { recursive: true });
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices['Pixel 7'] });
const pag = await ctx.newPage();
await pag.goto(URL, { waitUntil: 'load' }); await pag.waitForTimeout(3000);
await pag.locator('#neg').scrollIntoViewIfNeeded(); await pag.locator('#neg').fill('Panadería Luna');
await pag.locator('#coser').tap(); await pag.waitForTimeout(9000);            // que termine de coser
await pag.evaluate(() => document.getElementById('zonaNombre').scrollIntoView({ block: 'center' })); await pag.waitForTimeout(1500);
// cuántos píxeles del lienzo cambian cada 100 ms
const medir = () => pag.evaluate(async () => {
  const cv = document.getElementById('lienzoN'), c = cv.getContext('2d'); const W = cv.width, H = cv.height; let prev = c.getImageData(0, 0, W, H).data; const r = [];
  for (let i = 0; i < 15; i++) { await new Promise((s) => setTimeout(s, 100)); const d = c.getImageData(0, 0, W, H).data; let n = 0; for (let j = 3; j < d.length; j += 4) if (Math.abs(d[j] - prev[j]) > 60) n++; r.push(n); prev = d; }
  return r;
});
const quieto = await medir();
const caja = await pag.locator('#zonaNombre').boundingBox(), cdp = await ctx.newCDPSession(pag);
const x = caja.x + caja.width / 2, y0 = caja.y + caja.height / 2;
const medicion = medir();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - k * 6, y: y0 - k * 12 }] }); await pag.waitForTimeout(30); }
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
const conDedo = await medicion;
await pag.locator('#zonaNombre').screenshot({ path: `out/parpadeo2/${ETQ}-despues-del-dedo.png` });
const suma = (a) => a.reduce((s, v) => s + v, 0);
console.log(`== ${ETQ} · ${URL}\n  sin tocar: ${suma(quieto)} píxeles cambiaron en 1,5 s  [${quieto.join(' ')}]\n  con el dedo: ${suma(conDedo)} píxeles cambiaron en 1,5 s  [${conDedo.join(' ')}]`);
await nav.close();
