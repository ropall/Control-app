## PRD padre

`issues/prd.md`

## Que construir

La lista de activos se ordena automáticamente por prioridad y las metas vencidas se destacan al tope. Corte sobre el módulo de ordenamiento y el estado derivado de vencimiento:

- Módulo `GoalSorter` (puro): vencidas al tope, luego por `deadline` ascendente, desempate determinista por `created_at`.
- Campo derivado `isOverdue` (`deadline < hoy AND current < target`) evaluado contra la fecha local del usuario.
- Frontend: aplicar el orden y marcar visualmente las metas vencidas (badge/estado).

Ver PRD "Ordenamiento" y módulo `GoalSorter`.

## Criterios de aceptacion

- [ ] `GET /v1/goals?status=active` (o el render del frontend) devuelve las activas ordenadas: vencidas primero, luego por fecha más próxima.
- [ ] Empates de fecha se resuelven de forma determinista por `created_at`.
- [ ] Las metas vencidas se muestran al tope con marca visual de vencida.
- [ ] Tests unitarios de `GoalSorter`: vencidas al tope, orden por fecha, desempate determinista y estabilidad.

## Bloqueado por

- Bloqueado por `issues/001-esqueleto-crear-listar-metas.md`

## Historias de usuario abordadas

- Historia de usuario 6
- Historia de usuario 7
