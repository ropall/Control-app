## PRD padre

`issues/prd.md`

## Que construir

El usuario corrige un error o retira dinero registrando un aporte de monto negativo (asiento compensatorio), sin romper la inmutabilidad del ledger. Extiende `POST /v1/goals/:id/contributions` y `ContributionPolicy`:

- Aceptar montos negativos, validando que `current_amount + amount >= 0` (piso en 0).
- Registrar un aporte negativo dispara `ConfirmModal` (es una corrección/retiro).

Ver PRD "Modelo de datos", "Confirmaciones" y módulo `ContributionPolicy`.

## Criterios de aceptacion

- [ ] Un aporte negativo válido reduce `current_amount` en la misma transacción y queda como fila inmutable en el ledger.
- [ ] Un aporte negativo que dejaría `current_amount < 0` es rechazado.
- [ ] Registrar un aporte negativo dispara `ConfirmModal` antes de aplicarse.
- [ ] Test unitario de `ContributionPolicy` cubre el piso en 0 (rechaza el aporte que dejaría saldo negativo) y la detección de que un aporte negativo requiere confirmación.

## Bloqueado por

- Bloqueado por `issues/002-aportes-positivos-barra-progreso.md`
- Bloqueado por `issues/003-editar-eliminar-metas-confirmaciones.md`

## Historias de usuario abordadas

- Historia de usuario 10
- Historia de usuario 11
