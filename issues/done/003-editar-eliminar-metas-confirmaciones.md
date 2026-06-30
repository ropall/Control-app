## PRD padre

`issues/prd.md`

## Que construir

El usuario edita los datos planos de una meta y la elimina con confirmación. Introduce el patrón de confirmación reutilizable:

- `PATCH /v1/goals/:id` para editar `name`, `target_amount` y `deadline` (campos planos), aplicando las validaciones del PRD. La `deadline` es editable a cualquier fecha (se avisa si queda en el pasado); `currency` es inmutable.
- `DELETE /v1/goals/:id` como soft-delete (`deleted_at`), ocultando la meta de todas las vistas pero conservando su ledger.
- Componente `ConfirmModal` reutilizable.
- Reglas de confirmación de este corte: eliminar; reducir `target_amount` por debajo del `current_amount` ya ahorrado.

Ver PRD "Confirmaciones", "Validaciones" y "Transiciones de estado".

## Criterios de aceptacion

- [ ] `PATCH /v1/goals/:id` actualiza nombre, monto objetivo y fecha; rechaza cambios inválidos (mismas reglas que creación, salvo deadline en pasado que se permite con aviso).
- [ ] Intentar cambiar `currency` es rechazado.
- [ ] `DELETE /v1/goals/:id` marca `deleted_at`, la meta desaparece de las vistas y su ledger persiste en BD.
- [ ] Eliminar dispara `ConfirmModal` antes de aplicarse.
- [ ] Reducir `target_amount` por debajo del `current_amount` dispara `ConfirmModal`.
- [ ] Cambios menores (renombrar, subir objetivo, mover fecha al futuro) NO disparan confirmación.

## Bloqueado por

- Bloqueado por `issues/001-esqueleto-crear-listar-metas.md`

## Historias de usuario abordadas

- Historia de usuario 12
- Historia de usuario 13
- Historia de usuario 22

## Notas de implementación (corte 003)

- Dominio (TDD): `evaluateGoalUpdate` puro en `backend/src/domain/goal-update.ts`
  (15 tests). Edición parcial; reutiliza los validadores de creación, ahora
  extraídos y exportados desde `goal-validation.ts` (`validateName`,
  `validateTargetAmount`, `validateDeadlineShape`). Diferencias de edición:
  `deadline` en el pasado se permite con **warning** (no error); `currency`
  presente se **rechaza** (inmutable). Decide `requiresConfirmation = true` solo
  al reducir `targetAmount` por debajo del `currentAmount` ya ahorrado (igual no
  cuenta como "por debajo").
- Backend: `GoalsRepository.findById/update/softDelete` (UPDATE parcial dinámico;
  soft-delete con `deleted_at = now()`, ledger intacto). `GoalsService.updateGoal`
  traduce el dominio a HTTP: 400 (inválido), **409 `requiresConfirmation`** si el
  cambio destructivo llega sin `confirm: true`, o aplica y mapea. `deleteGoal`
  hace soft-delete (404 si no existe). Controller: `PATCH /v1/goals/:id` y
  `DELETE /v1/goals/:id` (204). Sin migración nueva (`deleted_at` ya existía).
- Patrón de confirmación: el backend es la autoridad de la regla data-dependiente
  (reducir objetivo); el frontend nunca la recalcula. Reintenta con `confirm: true`
  tras el 409. El borrado siempre pasa por el modal en el frontend (siempre
  destructivo), sin flag de backend.
- Frontend: `ConfirmModal` reutilizable; `api-client` `updateGoal/deleteGoal` con
  `ConfirmationRequiredError` (409); hooks `useUpdateGoal` y `useDeleteGoal`
  (optimistic: la meta desaparece al instante y se restaura si falla);
  `EditGoalForm` (edita nombre/objetivo/fecha, modal al reducir objetivo) y
  `GoalCard` con botones Editar/Eliminar.

Feedback loops verificados: 55 tests pass, typecheck limpio (backend+frontend).
Notas para el próximo corte: la ruta service→repositorio (SQL) no se ejecutó en
runtime (sin Postgres), consistente con cortes previos; el test de integración
"soft-delete conserva el ledger" requiere Postgres y queda pendiente. `currency`
se rechaza si está **presente** en el PATCH (aunque sea igual): el frontend no la
envía. El `ConfirmModal` queda listo para reutilizarse en abandonar (007) y
aportes negativos (004).
