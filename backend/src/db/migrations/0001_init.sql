-- Migración 0001: esquema inicial de metas de ahorro.
-- Entidad autocontenida `goals`. El ledger `contributions` llega en el corte 002.

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

CREATE TABLE IF NOT EXISTS goals (
  id             UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        TEXT            NOT NULL,
  name           TEXT            NOT NULL,
  target_amount  NUMERIC(14, 2)  NOT NULL,
  currency       CHAR(3)         NOT NULL,
  deadline       DATE            NOT NULL,
  -- Total cacheado; se mantiene en la misma transacción que cada aporte (corte 002).
  current_amount NUMERIC(14, 2)  NOT NULL DEFAULT 0,
  status         TEXT            NOT NULL DEFAULT 'active',
  created_at     TIMESTAMPTZ     NOT NULL DEFAULT now(),
  completed_at   TIMESTAMPTZ,
  deleted_at     TIMESTAMPTZ,

  CONSTRAINT goals_name_len      CHECK (char_length(name) BETWEEN 1 AND 80),
  CONSTRAINT goals_target_pos    CHECK (target_amount > 0),
  CONSTRAINT goals_current_floor CHECK (current_amount >= 0),
  CONSTRAINT goals_status_valid  CHECK (status IN ('active', 'abandoned'))
);

-- Vistas de activos: filtra por usuario + estado, ignorando eliminadas.
CREATE INDEX IF NOT EXISTS goals_user_active_idx
  ON goals (user_id, deadline)
  WHERE deleted_at IS NULL AND status = 'active';
