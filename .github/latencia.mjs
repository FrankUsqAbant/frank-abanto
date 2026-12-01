// Mide cuánto tarda Sofía: hasta la primera palabra y hasta terminar. Uso: SOFIA=<url> SOFIA_CLAVE_PRUEBAS=... node latencia.mjs
import fs from 'node:fs';
const BASE = (process.env.SOFIA || 'https://recepcionista-frank.usquizafranquer.workers.dev').replace(/\/$/, '');
const CLAVE = process.env.SOFIA_CLAVE_PRUEBAS || '';
const REAL = fs.existsSync('.github/sofia-real');   // canal real: Frank recibe el aviso (nombre marcado como PRUEBA)
const frases = ['Hola, tengo una pastelería en Cajamarca', '¿Cuánto cuesta una página web?', 'Quiero que mis clientes pidan tortas por la web', 'Para fin de mes',
  REAL ? 'Me llamo Rosa PRUEBA de Claude' : 'Me llamo Rosa', 'Mi celular es 987 654 321', 'rosa.prueba@ejemplo.com', 'El jueves a las 4 de la tarde', 'Gracias, hasta luego'];
const sesion = 'lat' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const lineas = [`== Latencia de Sofía · ${BASE}`];
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
for (const texto of frases) {
  const t0 = Date.now(); let primera = 0, respuesta = '', estado = '', ficha = null;
  const r = await fetch(BASE + '/chat', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://frank-abanto.pages.dev' },
    body: JSON.stringify({ sesion, texto, prueba: !REAL, clave: CLAVE }) });
  if ((r.headers.get('content-type') || '').includes('event-stream')) {
    const lector = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    while (true) {
      const { value, done } = await lector.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const l = buf.slice(0, i).trim(); buf = buf.slice(i + 2); if (!l.startsWith('data:')) continue;
        const ev = JSON.parse(l.slice(5));
        if ((ev.t === 'texto' || ev.t === 'reemplazar') && !primera) primera = Date.now() - t0;
        if (ev.t === 'texto') respuesta += ev.d; if (ev.t === 'reemplazar') respuesta = ev.d; if (ev.t === 'fin') { estado = ev.estado || (ev.caida ? 'CAIDA' : ''); ficha = ev.depurar || null; }
      }
    }
  } else { const j = await r.json(); respuesta = j.respuesta || JSON.stringify(j); estado = j.estado || ''; primera = Date.now() - t0; }
  const total = Date.now() - t0;
  lineas.push(`  ${String(primera).padStart(5)} ms 1ª palabra · ${String(total).padStart(5)} ms total · [${estado}] C: ${texto}\n        S: ${respuesta.replace(/\s+/g, ' ').slice(0, 220)}${ficha ? '\n        anotado: ' + JSON.stringify(ficha) : ''}`);
  await pausa(6500);   // freno: 10 por minuto
}
fs.mkdirSync('out', { recursive: true }); fs.appendFileSync('out/latencia.txt', lineas.join('\n') + '\n\n'); console.log(lineas.join('\n'));
