-- Seguridad (2026-11-30): freno propio por IP/día y marca de "pasó el filtro antibots".
CREATE TABLE IF NOT EXISTS limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL);
ALTER TABLE conversaciones ADD COLUMN verificada INTEGER NOT NULL DEFAULT 0;
