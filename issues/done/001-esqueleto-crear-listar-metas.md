## PRD padre

`issues/prd.md`

## Que construir

Esqueleto caminante de extremo a extremo: el usuario puede crear una meta de ahorro y verla en una lista de metas activas. Este corte establece y cablea todas las capas del microservicio:

- Backend NestJS + TypeScript con conexión a PostgreSQL y migraciones; tabla `goals` con `id` (UUID), `user_id`, `name`, `target_amount` (NUMERIC(14,2)), `currency` (ISO 4217), `deadline` (fecha), `current_amount` (cacheado, inicia en 0), `status` (`active` por defecto), `created_at`, `completed_at` (nullable), `deleted_at` (nullable).
- Inyección de `user_id` de prueba (middleware que lo lee de header o usa un valor fijo en Fase 1; autenticación delegada — ver PRD "Arquitectura").
- Endpoints `POST /v1/goals` (crear, con validaciones de creación del PRD) y `GET /v1/goals?status=active` (listar activas del usuario, sin paginar).
- Módulo `GoalCalculator` con los campos derivados de solo lectura en la respuesta.
- Frontend React + Vite + TanStack Query + Tailwind: vista de lista (`GoalList`/`GoalCard`) que muestra nombre, monto objetivo, restante y moneda, y un formulario de creación de meta.

## Criterios de aceptacion

- [ ] Crear una meta vía `POST /v1/goals` la persiste asociada al `user_id` y la devuelve con `id` UUID y `currentAmount=0`.
- [ ] `GET /v1/goals?status=active` devuelve solo las metas activas (no eliminadas) del usuario.
- [ ] Cada meta en la respuesta incluye los campos derivados `currentAmount`, `remainingAmount`, `progressPercent`, `isAchieved`, `isOverdue`, `status`.
- [ ] Validaciones rechazan: `name` vacío o >80, `target_amount <= 0`, `deadline` ausente o no futura, `currency` no ISO 4217.
- [ ] `target_amount` se almacena y devuelve con precisión decimal exacta (sin error de punto flotante).
- [ ] El frontend muestra la lista de metas activas con nombre, objetivo, restante y moneda, y permite crear una meta nueva.
- [ ] Tests unitarios de `GoalCalculator` cubren `remainingAmount`, `progressPercent` e `isAchieved` en el límite exacto.

## Bloqueado por

Ninguno - puede comenzar inmediatamente.

## Historias de usuario abordadas

- Historia de usuario 1
- Historia de usuario 2
- Historia de usuario 3
- Historia de usuario 5 (parcial)
- Historia de usuario 24
- Historia de usuario 27
- Historia de usuario 28

## Notas de implementación (iteración 1)

Esqueleto de extremo a extremo implementado en monorepo npm workspaces.

**Decisiones clave**
- Dinero como `bigint` de unidades mínimas (centavos) en el dominio; en el borde
  de la API se serializa como string decimal (`"1234.56"`), nunca como float.
  `node-postgres` devuelve `NUMERIC` como string, preservando la precisión.
- Reglas de negocio en módulos puros (`backend/src/domain/`): `GoalCalculator`
  (`deriveGoalFields`), `money` (parse/format) y `validateGoalCreation`. El
  frontend nunca las recalcula.
- Validación de moneda ISO 4217 vía `Intl.supportedValuesOf('currency')` (ICU),
  sin lista embebida que mantener.
- Test runner sin framework pesado: `node --import tsx --test` sobre el dominio.
- `user_id` inyectado por `UserContextMiddleware` (cabecera `x-user-id`, valor
  de desarrollo por defecto). Autenticación delegada.

**Cobertura de criterios**
- POST/GET `/v1/goals`, persistencia con `current_amount=0`, derivados en la
  respuesta, validaciones, orden por `deadline`/`created_at`, frontend con
  lista + formulario: implementados.
- Tests unitarios de `GoalCalculator` (incl. `isAchieved` en el límite exacto),
  `money` y validación: escritos.

**Verificación pendiente (entorno)**
- En esta sesión el sandbox bloqueó la ejecución de `npm`/`node`, así que NO se
  pudieron correr `npm install`, `npm run test`, `npm run typecheck` ni las
  migraciones. Deben ejecutarse en el entorno AFK/docker (donde `npm` está
  disponible). Los tests del dominio solo dependen de `tsx`.
- Capas HTTP/BD (NestJS, `pg`) y frontend (Vite) están escritas según patrones
  estándar pero no verificadas en runtime en esta sesión.

**Para la siguiente iteración**
- Correr `npm install` + `npm run migrate --workspace backend` contra una BD
  Postgres y validar el flujo POST→GET de punta a punta.
- Considerar zona horaria del usuario para `isOverdue` (hoy se usa UTC del
  servidor) — relevante para el corte 005.
