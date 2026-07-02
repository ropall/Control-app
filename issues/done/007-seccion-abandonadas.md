## PRD padre

`issues/prd.md`

## Que construir

El usuario marca una meta como abandonada (con confirmación) y la consulta en su propia sección, separada de eliminar. Corte sobre el estado explícito de abandono:

- `POST /v1/goals/:id/abandon` pone `status=abandoned` (con `ConfirmModal`).
- `GET /v1/goals?status=abandoned` con **paginación por cursor**.
- Las abandonadas salen de activos pero conservan su ledger; abandonar ≠ eliminar.
- Frontend: vista "Abandonadas".

Ver PRD "Estados de una meta" y "Transiciones de estado".

## Criterios de aceptacion

- [x] `POST /v1/goals/:id/abandon` cambia `status` a `abandoned` y la meta sale de activos.
- [x] Abandonar dispara `ConfirmModal` antes de aplicarse.
- [x] `GET /v1/goals?status=abandoned` lista las abandonadas del usuario, paginadas por cursor.
- [x] Una meta abandonada conserva su ledger (no es un borrado).
- [x] La vista "Abandonadas" muestra las metas abandonadas.

## Bloqueado por

- Bloqueado por `issues/003-editar-eliminar-metas-confirmaciones.md`

## Historias de usuario abordadas

- Historia de usuario 19
- Historia de usuario 20

## Notas de implementación (corte 007)

- **Migración 0004:** agrega `goals.abandoned_at TIMESTAMPTZ` + índice
  `goals_user_abandoned_idx` (mismo patrón que el índice de Logrados del
  corte 006). `status` ya admitía `'abandoned'` desde la migración 0001, así
  que no hizo falta tocar el CHECK.
- **Cursor compartido:** `GoalCursor` (dominio, con tests) se generalizó de
  `{ completedAt, id }` a `{ at, id }` para servir tanto a Logrados
  (`completed_at`) como a Abandonadas (`abandoned_at`) sin duplicar el
  codec. `GoalsService` extrajo `paginateHistory` (privado) para compartir la
  lógica de página/cursor entre `listAchievedGoals` y `listAbandonedGoals`.
- **Backend:** `GoalsRepository.abandon` hace `UPDATE ... WHERE status =
  'active'` (idempotente: abandonar una ya abandonada devuelve 404, igual que
  eliminar una ya eliminada). Sin 409 de confirmación en el backend —
  abandonar no toca el ledger ni es irreversible en números, así que la
  confirmación es responsabilidad exclusiva del `ConfirmModal` del frontend
  (mismo patrón que eliminar).
- **Frontend:** `AbandonedGoalList`/`AbandonedGoalCard` (solo lectura, mismo
  esquema que Logrados) + botón "Abandonar" en `GoalCard` con
  `ConfirmModal`/`useAbandonGoal` (optimistic UI igual que eliminar). Nueva
  pestaña "Abandonadas" en `App`.

Feedback loops verificados: 65 tests pass, typecheck limpio (backend+frontend).
Nota: reactivar una abandonada es el corte 008 (bloqueado por este), aún sin
construir; `AbandonedGoalCard` es de solo lectura a propósito.
