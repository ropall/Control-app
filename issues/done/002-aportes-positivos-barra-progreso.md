## PRD padre

`issues/prd.md`

## Que construir

El usuario registra aportes positivos a una meta y ve la barra de progreso actualizarse al instante. Corte de extremo a extremo sobre el ledger de aportes:

- Tabla `contributions` como ledger inmutable (`id` UUID, `goal_id`, `user_id`, `amount` NUMERIC(14,2), `created_at`). Sin updates ni deletes de aportes.
- `POST /v1/goals/:id/contributions` registra un aporte positivo y actualiza `goals.current_amount` en la **misma transacción**.
- `GET /v1/goals/:id/contributions` devuelve el historial.
- Módulo `ContributionPolicy` que valida el aporte (monto ≠ 0, meta no eliminada). El piso en 0 para negativos se aborda en su corte; aquí solo positivos.
- Frontend: `ContributionForm` rápido y `ProgressBar`, con **optimistic UI** (la barra se mueve al instante y reconcilia con la respuesta).

Ver PRD "Modelo de datos", "Contrato de API" y "Tiempo real".

## Criterios de aceptacion

- [ ] Registrar un aporte positivo inserta una fila en `contributions` y suma a `current_amount` en la misma transacción.
- [ ] `current_amount` cacheado siempre coincide con `SUM(contributions.amount)` de la meta.
- [ ] `GET /v1/goals/:id/contributions` lista los aportes de la meta.
- [ ] Un aporte de monto 0 es rechazado.
- [ ] La barra de progreso refleja el aporte inmediatamente (optimistic update) y se reconcilia con el backend.
- [ ] Test unitario de `ContributionPolicy` (rechazo de monto 0) y test de integración "registrar aporte actualiza el total cacheado en la misma transacción".

## Bloqueado por

- Bloqueado por `issues/001-esqueleto-crear-listar-metas.md`

## Historias de usuario abordadas

- Historia de usuario 5
- Historia de usuario 8
- Historia de usuario 9
- Historia de usuario 23
