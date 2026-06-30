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

- [ ] Al cruzar `current_amount >= target_amount` la meta sale de la lista de activos.
- [ ] `GET /v1/goals?status=achieved` devuelve las logradas del usuario, paginadas por cursor.
- [ ] `completed_at` se fija en la primera culminación y se usa solo para orden/historial.
- [ ] La vista "Logrados" muestra las metas culminadas.
- [ ] Test de integración: registrar el aporte que alcanza el objetivo retira la meta de activos y la hace aparecer en logrados.

## Bloqueado por

- Bloqueado por `issues/002-aportes-positivos-barra-progreso.md`

## Historias de usuario abordadas

- Historia de usuario 14
- Historia de usuario 15
