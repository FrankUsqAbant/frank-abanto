-- Base de datos de Sofía (Cloudflare D1 "sofia"). Esquema completo y actual.
-- Crear desde cero: npx wrangler@4 d1 execute sofia --remote --file esquema.sql
CREATE TABLE IF NOT EXISTS conversaciones (
  id TEXT PRIMARY KEY,                       -- id de sesión del navegador del cliente
  creada TEXT NOT NULL,
  actualizada TEXT NOT NULL,
  canal TEXT NOT NULL DEFAULT 'web',         -- web | formulario | prueba
  estado TEXT NOT NULL DEFAULT 'curioso',    -- curioso | interesado | listo | spam
  ficha TEXT NOT NULL DEFAULT '{}',          -- negocio, rubro, necesidad, plazo, nombre, telefono, correo (JSON)
  notion_id TEXT,
  aviso TEXT,                                -- huella de lo último que se avisó a Telegram
  verificada INTEGER NOT NULL DEFAULT 0,     -- 1 = pasó el filtro antibots (Turnstile)
  cerrada INTEGER NOT NULL DEFAULT 0,        -- 1 = el cliente se despidió con sus datos (se avisa sin esperar 15 min)
  aviso_hora TEXT                            -- cuándo se procesó por última vez para Notion/Telegram
);
CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conv_id TEXT NOT NULL REFERENCES conversaciones(id),
  rol TEXT NOT NULL,                         -- cliente | sofia
  texto TEXT NOT NULL,
  hora TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mensajes_conv ON mensajes(conv_id, id);
-- frenos por IP y topes diarios (se borran solos al vencer)
CREATE TABLE IF NOT EXISTS limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL);
