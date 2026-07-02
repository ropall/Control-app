-- Migración 0003: bóveda de "Logrados" (corte 006).
-- Índice para la paginación por cursor de metas logradas: status='active' con
-- current_amount >= target_amount, ordenadas por completed_at desc (empate
-- desempatado por id desc, igual que la consulta de listAchieved).

CREATE INDEX IF NOT EXISTS goals_user_achieved_idx
  ON goals (user_id, completed_at DESC, id DESC)
  WHERE deleted_at IS NULL AND status = 'active' AND current_amount >= target_amount;
