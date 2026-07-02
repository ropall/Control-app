## PRD padre

`issues/prd.md`

## Que construir

El usuario reactiva una meta (lograda, vencida o abandonada) asignándole una nueva fecha límite, eligiendo conservar el saldo o empezar desde cero. Corte sobre el módulo de transiciones:

- `POST /v1/goals/:id/reactivate` con body `{ newDeadline, keepBalance: boolean }`.
- Módulo `GoalTransitions` (puro) decide los efectos:
  - **conservar saldo** → solo edita la fecha (no toca el ledger).
  - **desde cero** → inserta un asiento compensatorio negativo que lleva el saldo a 0 + nueva fecha.
- Reactivar una **lograda restándole saldo** dispara `ConfirmModal` y la devuelve a activos.
- Reactivar desde "Abandonadas" devuelve `status=active`.

Ver PRD "Transiciones de estado" y módulo `GoalTransitions`.

## Criterios de aceptacion

- [ ] Reactivar conservando saldo solo cambia la `deadline` y no inserta aportes.
- [ ] Reactivar desde cero inserta un asiento compensatorio que deja `current_amount` en 0 y respeta la inmutabilidad del ledger.
- [ ] Reactivar una meta lograda restándole saldo dispara `ConfirmModal` y la mueve de Logrados a activos.
- [ ] Reactivar una meta abandonada la devuelve a `status=active`.
- [ ] `newDeadline` se valida como fecha; la meta reaparece en activos tras reactivar.
- [ ] Tests unitarios de `GoalTransitions`: conservar saldo (no toca ledger), desde cero (asiento compensatorio correcto).

## Bloqueado por

- Bloqueado por `issues/004-aportes-negativos-correcciones.md`
- Bloqueado por `issues/005-ordenamiento-prioridad-metas-vencidas.md`
- Bloqueado por `issues/006-boveda-logrados.md`
- Bloqueado por `issues/007-seccion-abandonadas.md`

## Historias de usuario abordadas

- Historia de usuario 16
- Historia de usuario 17
- Historia de usuario 18
- Historia de usuario 21
