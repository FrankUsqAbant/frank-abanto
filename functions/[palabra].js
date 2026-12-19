// Dirección corta de las guías de los reels: frank-abanto.pages.dev/menu → abre la guía de ese reel.
// La palabra se busca en n8n (reels publicados de los últimos 30 días). Lo demás sigue igual:
// si no es una palabra de guía, se sirve la página normal; si no existe, lleva a servicios.
const RESERVADAS = new Set(['privacidad', 'proyectos', 'recepcionista', 'index', '404', 'robots', 'sitemap', 'llms', 'tarjeta', 'resena', 'nfc']);   // páginas propias: no se consulta n8n (más rápido)

export async function onRequest({ request, params, next }) {
  let p = '';
  try { p = decodeURIComponent(String(params.palabra || '')); } catch { return next(); }
  if (!/^[a-záéíóúüñ0-9-]{2,24}$/i.test(p) || RESERVADAS.has(p.toLowerCase())) return next();
  try {
    const r = await fetch('https://n8n.inmobiliariaandean.com/webhook/guia?p=' + encodeURIComponent(p), {
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (r.ok) {
      const j = await r.json();
      if (j && typeof j.url === 'string' && /^https:\/\//.test(j.url)) return Response.redirect(j.url, 302);
    }
  } catch {}
  const res = await next();
  if (res.status === 404) return Response.redirect(new URL('/#servicios', request.url).toString(), 302);
  return res;
}
