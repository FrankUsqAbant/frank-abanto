# Frank Abanto · Detalles de la web

[← Volver al inicio](https://github.com/FrankUsqAbant/frank-abanto#readme) · [Ver la web](https://frank-abanto.pages.dev/)

## Sobre mí

Soy **Frank Abanto**, desarrollador web radicado en Cajamarca, Perú. Construyo sitios web de alto impacto, herramientas a medida y automatizaciones de procesos con IA para negocios locales y proyectos digitales.

> *"No vendo plantillas. Tomo las medidas de tu negocio —cómo vendes, cómo respondes, qué haces a mano— y construyo solo lo que le queda bien."*

- **Especialidad:** Sitios web modernos, catálogos administrables, tiendas con pedidos por WhatsApp.
- **IA & Automatizaciones:** Asistentes y bots con IA (Gemini API, Telegram), workflows en n8n, conexión de APIs y bases de datos (Supabase).
- **Filosofía:** Cero código innecesario, máxima velocidad de carga, diseño cuidado al detalle y responsive en todo dispositivo.

## Cómo está construida

Página construida en un **único archivo estático (`index.html`)** sin build step ni dependencias externas:

- **Efectos Visuales:** Canvas 2D interactivo (física de puntadas bordadas) y WebGL Fragment Shader (seda viva con iluminación reactiva al cursor).
- **El probador:** el visitante escribe su negocio y elige web, asistente o automatización; el hilo le cose una muestra hecha para él.
- **La recepcionista:** asistente con IA (Cloudflare Workers AI) que atiende consultas, averigua lo que el cliente necesita, guarda la ficha en Notion y avisa por Telegram. Nunca da precios ni plazos.
- **Auto-adaptación:** detecta equipos lentos, conexiones lentas o «ahorro de datos» y `prefers-reduced-motion`: muestra lo esencial sin WebGL ni animaciones pesadas. El telón de entrada solo aparece en la primera página de cada visita.
- **Accesibilidad:** enlace «Saltar al contenido», textos para lectores de pantalla, anuncios cortos al coser una muestra y chat como registro accesible.
- **Proyectos solos:** un robot de GitHub Actions lee cada 5 días los repos con el tema `portfolio`, saca las capturas que falten y publica.
- **Despliegue:** Cloudflare Pages, automático en cada cambio a `main` (`.github/workflows/publicar.yml`).

## Organización del repositorio

```text
├── .github/
│   ├── assets/             # Portada animada, foto y detalles del README
│   └── workflows/
│       └── publicar.yml    # Publica en Cloudflare: en cada cambio y cada 5 días
├── fonts/                  # Fuentes propias (sin Google Fonts)
├── proyectos/              # Capturas de proyectos (las genera el robot)
├── recepcionista/          # Worker de la recepcionista (IA + Notion + Telegram)
│   ├── src/index.js
│   ├── wrangler.jsonc
│   └── conectar-*.ps1      # Guardan las llaves en Cloudflare sin mostrarlas
├── scripts/proyectos.mjs   # Arma proyectos.json y las capturas
├── index.html              # Sitio completo (HTML, CSS y JS en un archivo)
├── 404.html · robots.txt · sitemap.xml · _headers
└── logo.svg · favicon.svg · frank-avatar.webp
```

Lo que sabe la recepcionista se edita en Notion, en la página «Lo que sabe la recepcionista» (sin tocar código).

## Desarrollo local

```bash
# Servir localmente sin dependencias
npx serve .
```

*Parámetro útil:* `?sinseda` desactiva WebGL para pruebas en entornos sin GPU.

## Contacto

- **Web:** [frank-abanto.pages.dev](https://frank-abanto.pages.dev)
- **GitHub:** [@FrankUsqAbant](https://github.com/FrankUsqAbant)
- **X (Twitter):** [@FrankUsqAbanto](https://x.com/FrankUsqAbanto)
- **Reunión:** [Agendar llamada de 30 minutos](https://cal.com/franquer-abanto-i45gjj/frank.pages.dev)
