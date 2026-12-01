// Chequeo final de TODO el sitio: páginas, enlaces, encabezados de seguridad, consola, menú, las 3 muestras del probador y Sofía.
// Uso: URL=https://frank-abanto.pages.dev/ node .github/chequeo.mjs
import { chromium, devices } from 'playwright';
const BASE = (process.env.URL || 'https://frank-abanto.pages.dev/').replace(/\/$/, '');
const SOFIA = 'https://recepcionista-frank.usquizafranquer.workers.dev';
const malos = []; const ok = (c, txt) => { console.log(`  ${c ? '✅' : '❌'} ${txt}`); if (!c) malos.push(txt); };
const ruido = /cloudflareinsights|challenges\.cloudflare|turnstile|%c%|font-size:0|Refused to connect to 'data:/i;

console.log('== PÁGINAS Y ARCHIVOS');
const pide = async (u, o = {}) => { try { return await fetch(u, { redirect: 'manual', ...o }); } catch (e) { return { status: 'ERR ' + e.message.slice(0, 40), headers: new Headers() }; } };
for (const [ruta, esperado] of [['/', 200], ['/privacidad', 200], ['/llms.txt', 200], ['/sitemap.xml', 200], ['/robots.txt', 200], ['/proyectos.json', 200], ['/pagina-que-no-existe-xyz', 404]]) {
  const r = await pide(BASE + ruta); ok(r.status === esperado, `${ruta} -> ${r.status} (esperado ${esperado})`);
}
const vieja = await pide('https://abanto.pages.dev/'); ok(vieja.status === 301 && (vieja.headers.get('location') || '').includes('frank-abanto'), `sitio viejo abanto.pages.dev -> ${vieja.status} ${vieja.headers.get('location') || ''}`);
const salud = await (await fetch(SOFIA + '/salud')).json().catch(() => ({})); ok(salud.ok && salud.fuente === 'notion', `Sofía /salud: ${JSON.stringify(salud)}`);

console.log('== ENCABEZADOS DE SEGURIDAD');
const h = (await pide(BASE + '/')).headers;
for (const k of ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options'])
  ok(!!h.get(k), `${k}: ${(h.get(k) || 'FALTA').slice(0, 70)}`);

console.log('== ENLACES DE LA PÁGINA');
const html = await (await fetch(BASE + '/')).text();
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];
for (const a of hrefs) {
  if (a.includes('${')) continue;   // plantillas del código (carrusel), no son enlaces
  if (a.startsWith('#')) { if (a.length > 1) ok(ids.has(a.slice(1)), `ancla ${a}`); continue; }
  if (/^(mailto|tel):/.test(a)) { ok(/^(mailto:[^@]+@[^@]+|tel:\+?\d{6,})/.test(a), `${a}`); continue; }
  if (/fonts\.(googleapis|gstatic)/.test(a)) continue;
  const u = a.startsWith('http') ? a : BASE + (a.startsWith('/') ? a : '/' + a);
  let r = await pide(u, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (chequeo de enlaces)' } });
  const bloquea = /linkedin|instagram|x\.com|twitter|wa\.me|whatsapp/.test(u) && [999, 403, 429, 400].includes(r.status);
  ok(r.status < 400 || bloquea, `${u.slice(0, 80)} -> ${r.status}${bloquea ? ' (la red social bloquea robots: normal)' : ''}`);
}
const og = html.match(/property="og:image" content="([^"]+)"/); if (og) { const r = await pide(og[1], { redirect: 'follow' }); ok(r.status === 200, `imagen para compartir ${og[1]} -> ${r.status}`); }

console.log('== NAVEGADOR: CONSOLA, MENÚ, PROBADOR Y SOFÍA');
const nav = await chromium.launch();
for (const [nombreDisp, disp] of [['móvil', devices['Pixel 7']], ['escritorio', { viewport: { width: 1366, height: 800 } }]]) {
  const ctx = await nav.newContext({ ...disp }); const pag = await ctx.newPage();
  await pag.addInitScript((clave) => { try { localStorage.setItem('sofia-prueba', '1'); localStorage.setItem('sofia-clave', clave); } catch (e) {} }, process.env.SOFIA_CLAVE_PRUEBAS || '');
  const errores = []; pag.on('console', (m) => { if (m.type() === 'error' && !ruido.test(m.text())) errores.push(m.text().slice(0, 120)); });
  pag.on('pageerror', (e) => errores.push('JS: ' + String(e).slice(0, 120)));
  pag.on('requestfailed', (r) => { if (!ruido.test(r.url())) errores.push('falló ' + r.url().slice(0, 90)); });
  pag.on('response', (r) => { if (r.status() >= 400 && !ruido.test(r.url())) errores.push(r.status() + ' ' + r.url().slice(0, 90)); });
  await pag.goto(BASE + '/', { waitUntil: 'load' }); await pag.waitForTimeout(3500);
  // menú: cada enlace interno lleva a una sección que existe y queda en pantalla
  const anclas = await pag.$$eval('header a[href^="#"], nav a[href^="#"]', (as) => as.map((a) => a.getAttribute('href')).filter((x) => x.length > 1));
  for (const a of [...new Set(anclas)]) { const vis = await pag.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; el.scrollIntoView({ behavior: 'instant' }); const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, a); ok(vis, `${nombreDisp} · menú ${a} lleva a su sección`); }
  // las 3 muestras del probador
  for (const tipo of ['web', 'asistente', 'auto']) {
    await pag.locator('#neg').scrollIntoViewIfNeeded(); await pag.locator('#neg').fill('Ferretería Sol');
    await pag.locator(`input[name="tipo"][value="${tipo}"]`).check({ force: true });
    await pag.locator('#coser').click(); await pag.waitForTimeout(6500);
    const r = await pag.evaluate(() => ({ ver: document.querySelectorAll('#muestra .ver').length, nombre: document.getElementById('nombreTxt').textContent, listo: document.getElementById('estadoPb').textContent, boton: !document.getElementById('coser').disabled }));
    ok(r.ver > 0 && r.nombre === 'Ferretería Sol' && /Listo/.test(r.listo) && r.boton, `${nombreDisp} · muestra "${tipo}": ${r.ver} piezas, nombre "${r.nombre}", botón libre ${r.boton}`);
  }
  // Sofía: se abre y contesta (canal de prueba: no avisa a Frank)
  const abierta = await pag.evaluate(() => !document.getElementById('recep').hidden); ok(abierta, `${nombreDisp} · Sofía se abre al terminar la muestra`);
  if (abierta) {
    const antes = await pag.locator('#msjs > *').count();
    await pag.locator('#txt').fill('¿Cómo trabaja Frank?'); await pag.locator('#enviar').click(); await pag.waitForTimeout(6000);
    const ult = await pag.locator('#msjs > *').last().textContent();
    ok((await pag.locator('#msjs > *').count()) > antes && /sastre|llamada/i.test(ult || ''), `${nombreDisp} · Sofía responde: "${(ult || '').slice(0, 70)}"`);
  }
  ok(errores.length === 0, `${nombreDisp} · sin errores en consola ni recursos rotos${errores.length ? ': ' + errores.slice(0, 4).join(' | ') : ''}`);
  // página de privacidad
  const errP = []; pag.removeAllListeners('console'); pag.on('console', (m) => { if (m.type() === 'error' && !ruido.test(m.text())) errP.push(m.text().slice(0, 100)); });
  await pag.goto(BASE + '/privacidad', { waitUntil: 'load' }); ok((await pag.title()).length > 5 && errP.length === 0, `${nombreDisp} · privacidad carga sin errores (${await pag.title()})`);
  await ctx.close();
}
await nav.close();
console.log(`\nRESULTADO: ${malos.length ? malos.length + ' problema(s):\n - ' + malos.join('\n - ') : 'todo OK'}`);
