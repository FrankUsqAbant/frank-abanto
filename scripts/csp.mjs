// Calcula la Content-Security-Policy (CSP) del sitio al publicar: huellas sha256 de cada <script> en línea de las páginas.
// Si alguien logra meter código en la página, el navegador no lo ejecuta porque su huella no está en la lista.
// Uso: node scripts/csp.mjs dist   (agrega la CSP al bloque /* de dist/_headers)
import fs from 'node:fs';
import crypto from 'node:crypto';
const dir = process.argv[2] || 'dist';
const huellas = new Set();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.html'))) {
  const html = fs.readFileSync(`${dir}/${f}`, 'utf8');
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1] || '';
    if (/\ssrc=/.test(attrs) || /type="application\/ld\+json"/.test(attrs)) continue;   // externos y datos no se ejecutan en línea
    huellas.add(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
}
const SOFIA = 'https://recepcionista-frank.usquizafranquer.workers.dev', TURNSTILE = 'https://challenges.cloudflare.com';
const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...huellas].join(' ')} ${TURNSTILE} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://opengraph.githubassets.com",
  "font-src 'self'",
  `connect-src 'self' ${SOFIA} https://api.github.com https://cloudflareinsights.com`,
  `frame-src ${TURNSTILE}`,
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'", 'upgrade-insecure-requests',
].join('; ');
// va DENTRO del bloque "/*" que ya existe: Cloudflare aplica solo el último bloque con la misma ruta, y un segundo "/*" borraba Permissions-Policy y X-Frame-Options
const cab = fs.readFileSync(`${dir}/_headers`, 'utf8'), extra = `  Content-Security-Policy: ${csp}\n  Cross-Origin-Opener-Policy: same-origin\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n`;
if (!/^\/\*\n/m.test(cab)) throw new Error('_headers sin bloque /*');
fs.writeFileSync(`${dir}/_headers`, cab.replace(/^\/\*\n/m, `/*\n${extra}`));
console.log(`CSP con ${huellas.size} huellas de scripts en línea`);
