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
