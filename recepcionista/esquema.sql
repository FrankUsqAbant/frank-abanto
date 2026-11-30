-- Base de datos de Sofía (Cloudflare D1). Guarda TODAS las conversaciones, mensaje por mensaje.
CREATE TABLE IF NOT EXISTS conversaciones (
  id TEXT PRIMARY KEY,            -- id de sesión del navegador del cliente
  creada TEXT NOT NULL,
  actualizada TEXT NOT NULL,
  canal TEXT NOT NULL DEFAULT 'web',   -- web | formulario | prueba
  estado TEXT NOT NULL DEFAULT 'curioso',
  ficha TEXT NOT NULL DEFAULT '{}',    -- negocio, rubro, necesidad, plazo, nombre, telefono, correo (JSON)
  notion_id TEXT,
  aviso TEXT                           -- huella de lo último que se avisó a Telegram
);
CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conv_id TEXT NOT NULL REFERENCES conversaciones(id),
  rol TEXT NOT NULL,                   -- cliente | sofia
  texto TEXT NOT NULL,
  hora TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mensajes_conv ON mensajes(conv_id, id);
