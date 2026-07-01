## PRD padre

`issues/prd.md`

## Que construir

El usuario corrige un error o retira dinero registrando un aporte de monto negativo (asiento compensatorio), sin romper la inmutabilidad del ledger. Extiende `POST /v1/goals/:id/contributions` y `ContributionPolicy`:

- Aceptar montos negativos, validando que `current_amount + amount >= 0` (piso en 0).
- Registrar un aporte negativo dispara `ConfirmModal` (es una corrección/retiro).

Ver PRD "Modelo de datos", "Confirmaciones" y módulo `ContributionPolicy`.

## Criterios de aceptacion

- [x] Un aporte negativo válido reduce `current_amount` en la misma transacción y queda como fila inmutable en el ledger.
- [x] Un aporte negativo que dejaría `current_amount < 0` es rechazado.
- [x] Registrar un aporte negativo dispara `ConfirmModal` antes de aplicarse.
- [x] Test unitario de `ContributionPolicy` cubre el piso en 0 (rechaza el aporte que dejaría saldo negativo) y la detección de que un aporte negativo requiere confirmación.

## Notas de implementación (corte 004)

- **Dominio (TDD, 6 tests nuevos):** `evaluateContribution` ahora acepta montos
  negativos. Piso inclusivo `currentAmount + amount >= 0` (rechaza dejar saldo
  < 0; permite exactamente 0). Un aporte negativo marca `requiresConfirmation`;
  uno positivo no.
- **Backend:** DTO con `confirm`. `ContributionsService` responde 409
  `requiresConfirmation` si el aporte es negativo y falta `confirm:true` (mismo
  patrón que editar, corte 003). El piso se **reevalúa bajo el lock** en
  `recordContribution` (`SELECT ... FOR UPDATE`), que ahora devuelve un resultado
  discriminado `ok | not_found | floor` para distinguir 400 (piso) de 404. Sin
  migración (el CHECK `amount <> 0` ya permite negativos).
- **Frontend:** `CreateContributionInput.confirm`; `ContributionForm` captura el
  `ConfirmationRequiredError` (409) y muestra `ConfirmModal`; al confirmar
  reintenta con `confirm:true`. El optimistic UI existente ya maneja negativos.

Feedback loops: 60 tests pass, typecheck limpio (backend+frontend).
Nota: la ruta service->repo (SQL/FOR UPDATE, piso concurrente) no se verifica en
runtime (sin Postgres), consistente con cortes previos.

## Bloqueado por

- Bloqueado por `issues/002-aportes-positivos-barra-progreso.md`
- Bloqueado por `issues/003-editar-eliminar-metas-confirmaciones.md`

## Historias de usuario abordadas

- Historia de usuario 10
- Historia de usuario 11
