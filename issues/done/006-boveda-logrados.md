## PRD padre

`issues/prd.md`

## Que construir

Cuando una meta alcanza su objetivo desaparece de activos y pasa a la bóveda de "Logrados", consultable como historial paginado. Corte sobre la culminación derivada:

- Estado `isAchieved` derivado (`current_amount >= target_amount`); las logradas se excluyen de la lista de activos.
- Guardar `completed_at` (primera culminación) solo para historial/orden de la bóveda, nunca como fuente de verdad del filtro.
- `GET /v1/goals?status=achieved` con **paginación por cursor**.
- Frontend: vista "Logrados".

Ver PRD "Estados de una meta" y "Contrato de API".

## Criterios de aceptacion

- [x] Al cruzar `current_amount >= target_amount` la meta sale de la lista de activos.
- [x] `GET /v1/goals?status=achieved` devuelve las logradas del usuario, paginadas por cursor.
- [x] `completed_at` se fija en la primera culminación y se usa solo para orden/historial.
- [x] La vista "Logrados" muestra las metas culminadas.
- [~] Test de integración: registrar el aporte que alcanza el objetivo retira la meta de activos y la hace aparecer en logrados. (No hay Postgres disponible en este entorno para un test de integración real; ver notas de implementación).

## Bloqueado por

- Bloqueado por `issues/002-aportes-positivos-barra-progreso.md`

## Historias de usuario abordadas

- Historia de usuario 14
- Historia de usuario 15

## Notas de implementación (corte 006)

- **Dominio (TDD, 5 tests nuevos)**: `GoalCursor` (`goal-cursor.ts`) — módulo puro
  para codificar/decodificar el cursor opaco `(completedAt, id)` usado por la
  paginación de "Logrados" (roundtrip, rechazo de base64/JSON corrupto o con
  forma incorrecta). `GoalCalculator` ya cubría `isAchieved` en el límite exacto
  desde el corte 002; no requirió cambios.
- **Backend**:
  - `GoalsRepository.listActive` ahora excluye logradas
    (`AND current_amount < target_amount`), ya que `isAchieved` no es una
    columna sino una comparación derivada — se resuelve en SQL porque no
    depende de la fecha local (a diferencia de `isOverdue`).
  - `GoalsRepository.listAchieved(userId, cursor, limit)`: página de
    `status='active' AND current_amount >= target_amount`, orden
    `completed_at DESC, id DESC`, filtro de cursor con comparación de tupla
    `(completed_at, id) < (?, ?)`. Pide `limit + 1` filas para que el servicio
    detecte `hasMore` sin una segunda consulta.
  - `ContributionsRepository.recordContribution`: el `UPDATE` que suma el
    aporte ahora también fija `completed_at = now()` con un `CASE` atómico
    (solo si `completed_at IS NULL` y el nuevo total cruza el objetivo), dentro
    de la misma transacción con lock `FOR UPDATE` ya existente. Una vez fijado,
    `completed_at` no se vuelve a tocar aquí (retirar saldo de una lograda es
    el corte 008 de reactivación).
  - `GoalsService.listAchievedGoals`: decodifica el cursor (400 si es
    inválido), valida `limit` (default 20, máximo 100) y arma
    `{ items, nextCursor }`.
  - `GoalsController`: `GET /v1/goals?status=achieved&cursor=...&limit=...`
    junto al `status=active` existente; cualquier otro valor sigue siendo 400.
  - Migración `0003_achieved_index.sql`: índice parcial
    `(user_id, completed_at DESC, id DESC) WHERE deleted_at IS NULL AND status='active' AND current_amount >= target_amount`
    para que la paginación de Logrados no dependa de un seq scan.
- **Frontend**: `fetchAchievedGoals(cursor)` en el cliente API;
  `useAchievedGoals()` con `useInfiniteQuery` de TanStack Query;
  `AchievedGoalList`/`AchievedGoalCard` (solo lectura: sin editar/eliminar/
  aportar, eso corresponde a activos o a la reactivación del corte 008) con
  botón "Cargar más"; `App.tsx` gana un selector de pestañas Activas/Logrados.
  `useAddContribution` ahora invalida también la query de logrados al
  liquidarse, por si el aporte cruza el objetivo.

Feedback loops verificados: 65 tests pass (dominio), typecheck limpio
(backend+frontend), `vite build` limpio.

**Bloqueante para la próxima iteración**: no hay Postgres disponible en este
entorno (mismo problema documentado en los cortes 003/004), así que la ruta
completa `INSERT contribution → UPDATE current_amount/completed_at → sale de
activos → aparece en logrados` no se ejecutó contra una base real. La lógica
SQL fue revisada a mano (comparación de tupla para el cursor, `CASE` atómico
para `completed_at`) pero un test de integración real queda pendiente de
correr en un entorno con Postgres.
