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

- [ ] `POST /v1/goals/:id/abandon` cambia `status` a `abandoned` y la meta sale de activos.
- [ ] Abandonar dispara `ConfirmModal` antes de aplicarse.
- [ ] `GET /v1/goals?status=abandoned` lista las abandonadas del usuario, paginadas por cursor.
- [ ] Una meta abandonada conserva su ledger (no es un borrado).
- [ ] La vista "Abandonadas" muestra las metas abandonadas.

## Bloqueado por

- Bloqueado por `issues/003-editar-eliminar-metas-confirmaciones.md`

## Historias de usuario abordadas

- Historia de usuario 19
- Historia de usuario 20
