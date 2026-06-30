-- Migración 0002: ledger inmutable de aportes (corte 002).
-- Cada aporte es una fila inmutable: no se editan ni se borran. Las correcciones
-- se hacen con asientos compensatorios (montos negativos, corte 004). El total
-- `goals.current_amount` se mantiene en la misma transacción que inserta el aporte.

CREATE TABLE IF NOT EXISTS contributions (
  id         UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id    UUID           NOT NULL REFERENCES goals(id),
  user_id    TEXT           NOT NULL,
  amount     NUMERIC(14, 2) NOT NULL,
  created_at TIMESTAMPTZ    NOT NULL DEFAULT now(),

  -- Un aporte de monto 0 no tiene sentido (validado además en ContributionPolicy).
  CONSTRAINT contributions_amount_nonzero CHECK (amount <> 0)
);

-- Historial por meta en orden cronológico.
CREATE INDEX IF NOT EXISTS contributions_goal_idx
  ON contributions (goal_id, created_at);
