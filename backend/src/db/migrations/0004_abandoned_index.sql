-- Migración 0004: sección "Abandonadas" (corte 007).
-- `abandoned_at` marca cuándo se abandonó (para orden/historial, igual que
-- `completed_at` en Logrados). Índice para la paginación por cursor de metas
-- abandonadas, ordenadas por abandoned_at desc (empate desempatado por id desc,
-- igual que la consulta de listAbandoned).

ALTER TABLE goals ADD COLUMN IF NOT EXISTS abandoned_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS goals_user_abandoned_idx
  ON goals (user_id, abandoned_at DESC, id DESC)
  WHERE deleted_at IS NULL AND status = 'abandoned';
