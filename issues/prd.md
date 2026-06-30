# PRD — App de Metas de Ahorro (Microservicio)

> Fuente: `client.brief.md` (RopallDev, Product Owner).
> Diseño consolidado en sesión de grilling (13 decisiones + defaults). Este documento es la fuente de verdad.

## Enunciado del problema

Las personas que ahorran hacia varios objetivos a la vez (un viaje, un fondo de emergencia, un equipo nuevo) no tienen una forma simple de ver, en un solo lugar, cuánto llevan ahorrado de cada meta, cuánto les falta y cuál deberían priorizar según su fecha límite. Hoy lo llevan en la cabeza, en notas sueltas o en hojas de cálculo que no muestran progreso de un vistazo ni los obligan a actuar sobre las metas más urgentes. Tampoco tienen un registro fiable y auditable de los aportes que han ido haciendo, ni una separación clara entre lo que ya lograron, lo que están persiguiendo y lo que abandonaron.

## Solución

Una aplicación dedicada a la gestión de objetivos de ahorro, construida como **microservicio API-first** para integrarse luego a un ecosistema de finanzas personales. El usuario crea metas ilimitadas (nombre, monto objetivo, fecha límite, moneda), registra aportes de forma rápida desde el móvil o el PC, y ve un dashboard responsivo donde cada meta muestra una barra de progreso con su valor ahorrado, objetivo y restante. La lista se ordena automáticamente por urgencia (fechas más próximas y vencidas arriba). Las metas culminadas pasan a una bóveda de "Logrados"; las que el usuario decide no continuar van a "Abandonadas"; ambas son reactivables. Toda acción sustancial (eliminar, abandonar, retirar dinero) pide confirmación explícita. El historial de aportes es inmutable y auditable.

## Historias de usuario

1. Como usuario, quiero crear una meta de ahorro con nombre, monto objetivo, fecha límite y moneda, para empezar a seguir un objetivo concreto.
2. Como usuario, quiero crear tantas metas como necesite, para gestionar varios objetivos a la vez.
3. Como usuario, quiero ver todas mis metas activas como una lista, para tener una visión general de mis ahorros.
4. Como usuario, quiero que cada meta muestre una barra de progreso visual, para entender de un vistazo cuánto llevo.
5. Como usuario, quiero ver en cada meta el valor ahorrado, el objetivo y el restante, para saber exactamente cuánto me falta.
6. Como usuario, quiero que la lista se ordene automáticamente por fecha límite (lo más próximo a vencer arriba), para saber qué priorizar sin ordenar manualmente.
7. Como usuario, quiero que las metas ya vencidas y sin culminar aparezcan al tope marcadas como vencidas, para atender lo más urgente primero.
8. Como usuario, quiero registrar un aporte a una meta de forma rápida y fluida, para ir sumando dinero sobre la marcha.
9. Como usuario, quiero que la barra de progreso se actualice al instante al registrar un aporte, para tener feedback inmediato.
10. Como usuario, quiero registrar un aporte negativo (corrección o retiro), para deshacer un error o sacar dinero sin romper el historial.
11. Como usuario, quiero que el sistema me impida dejar una meta en saldo negativo, para que los números siempre tengan sentido.
12. Como usuario, quiero editar el nombre, el monto objetivo o la fecha límite de una meta, para ajustarla cuando cambian mis planes.
13. Como usuario, quiero que cualquier modificación sustancial o eliminación me pida confirmación, para no hacer cambios destructivos por error.
14. Como usuario, quiero que cuando una meta alcanza su objetivo desaparezca de activos y pase a "Logrados", para mantener mi lista activa limpia.
15. Como usuario, quiero consultar mis metas logradas en una sección histórica, para revisar lo que he conseguido.
16. Como usuario, quiero que si retiro dinero de una meta ya lograda se me pida confirmación y vuelva a activos, para reflejar que ya no está completa.
17. Como usuario, quiero reactivar una meta vencida poniéndole una nueva fecha límite, para darle una segunda oportunidad.
18. Como usuario, al reactivar una meta vencida con saldo a favor, quiero elegir entre conservar ese saldo o empezar desde cero, para decidir cómo continúo.
19. Como usuario, quiero marcar una meta vencida (o cualquier activa) como "abandonada", para sacarla de activos sin borrar su historial.
20. Como usuario, quiero consultar mis metas abandonadas en su propia sección, para tener registro de lo que dejé.
21. Como usuario, quiero reactivar una meta abandonada más adelante, para retomarla si cambio de opinión.
22. Como usuario, quiero eliminar una meta definitivamente (con confirmación), para deshacerme de algo que creé por error.
23. Como usuario, quiero ver el historial de aportes de una meta, para auditar cuánto y cuándo aporté.
24. Como usuario, quiero asignar una moneda a cada meta, para manejar objetivos en distintas divisas.
25. Como usuario, quiero usar la app cómodamente en el móvil, para registrar aportes en cualquier momento.
26. Como usuario, quiero usar la app en el PC, para planificar y ver el panorama general.
27. Como sistema/ecosistema futuro, quiero consumir metas y aportes vía una API versionada e independiente, para integrar el ahorro al resto de las finanzas personales sin fricción.
28. Como sistema, quiero que cada meta y aporte estén asociados a un `user_id`, para aislar los datos por usuario desde el inicio.
29. Como usuario, quiero que los históricos (logrados, abandonados) se paginen, para que la app siga siendo rápida con el tiempo.

## Decisiones de implementación

### Arquitectura
- **Microservicio API-first** autónomo en Fase 1, diseñado para integrarse a un ecosistema de finanzas personales.
- **Autenticación delegada**: el servicio NO gestiona login. Cada meta/aporte lleva `user_id` como clave de partición desde el día 1; el `user_id` se inyecta (token validado por gateway externo, o valor fijo de prueba en Fase 1). El esquema queda particionado correctamente para multi-usuario.
- **Stack backend**: NestJS + TypeScript + PostgreSQL.
- **Stack frontend**: React + Vite + TanStack Query + Tailwind CSS. SPA, 100% responsiva (móvil y PC).

### Modelo de datos
- **Entidades autocontenidas**: `goals` y `contributions`, sin dependencia de tablas de ingresos/gastos del ecosistema futuro.
- **Ledger inmutable**: cada aporte es una fila inmutable en `contributions`. No se editan ni se borran aportes; las correcciones se hacen con asientos compensatorios (montos negativos).
- **Total cacheado**: `goals.current_amount` se mantiene actualizado en la **misma transacción** que inserta cada aporte (lectura O(1), verdad auditable en el ledger).
- **Aportes positivos y negativos**, con regla de piso: `current_amount + nuevo_aporte >= 0` (nunca saldo negativo).
- **Dinero**: `NUMERIC(14,2)` en Postgres. En el borde de la API se serializa con cuidado (string o unidades mínimas), nunca como `number` flotante de JS.
- **Moneda**: campo `currency` (ISO 4217) por meta. Sin conversión entre divisas en Fase 1. `currency` es **inmutable** tras crear la meta. Los aportes heredan la moneda de su meta.
- **IDs**: UUID. **Timestamps** en UTC. `deadline` es una **fecha** (no datetime); "vencida" se evalúa contra la fecha local del usuario.

### Estados de una meta (3 secciones: Activos · Logrados · Abandonadas)
- **Estados derivados** (no se persisten como columna): `isAchieved = current_amount >= target_amount`; `isOverdue = deadline < hoy AND current_amount < target_amount`.
- **Estado explícito persistido**: columna `status` con `active` (default) y `abandoned`. Abandonar es una decisión del usuario, no derivable de los números.
- **Soft-delete**: columna `deleted_at`. Eliminar oculta la meta de todas las vistas pero conserva el ledger para auditoría. Eliminar ≠ abandonar.
- **Dashboard**: filtra por estado. Activos = `status=active AND deleted_at IS NULL` (incluye vencidas, mostradas arriba). Logrados = activas con `isAchieved`. Abandonadas = `status=abandoned`.
- `completed_at` (timestamp de la primera culminación) se guarda solo para historial/orden de la bóveda, nunca como fuente de verdad del filtro.

### Transiciones de estado
- **Culminar**: automático y derivado. Al alcanzar el objetivo la meta sale de activos y aparece en Logrados.
- **Reactivar una culminada restándole saldo**: requiere confirmación explícita; al confirmar baja el valor (aporte negativo) y reaparece en activos.
- **Reactivar una vencida o abandonada**: requiere nueva fecha límite. Opción del usuario:
  - **Conservar saldo** → solo se edita la fecha (no toca el ledger).
  - **Desde cero** → se inserta un asiento compensatorio negativo que lleva el saldo a 0 + nueva fecha (una sola entidad, ledger inmutable respetado).
- **Abandonar**: pone `status=abandoned` (con confirmación). Reactivable luego.
- **Eliminar**: soft-delete (con confirmación). Acción terminal salvo restauración administrativa.

### Ordenamiento (lista de activos)
- Vencidas al tope. Luego por `deadline` ascendente (más próxima primero). Empates de fecha = misma prioridad (mismo grupo de urgencia); desempate determinista por `created_at`.
- `deadline` obligatoria al crear y **en el futuro** en ese momento; editable después a cualquier fecha (se avisa si se pone en el pasado).

### Confirmaciones ("modificación sustancial")
Disparan modal de confirmación: eliminar, abandonar, reactivar una culminada restándole saldo, reducir `target_amount` por debajo del `current_amount` ya ahorrado, registrar un aporte negativo.
No requieren confirmación: renombrar, mover la fecha, subir el monto objetivo, registrar un aporte positivo normal.

### Validaciones
- `name`: obligatorio, 1–80 caracteres.
- `target_amount`: obligatorio, > 0.
- `deadline`: obligatoria; futura al crear; editable luego.
- `contribution.amount`: ≠ 0; si es negativo, `current_amount + amount >= 0`.
- `currency`: ISO 4217 válida, inmutable tras la creación.

### Contrato de API (API-first, prefijo `/v1`, híbrido REST + acciones)
- `POST /v1/goals` — crear meta.
- `GET /v1/goals?status=active|achieved|abandoned` — listar filtrado. Activos sin paginar (tope de seguridad ~200); históricos (logrados, abandonados) paginados por cursor.
- `GET /v1/goals/:id` — detalle, incluye su ledger de aportes.
- `PATCH /v1/goals/:id` — editar campos planos (nombre, monto objetivo, fecha).
- `DELETE /v1/goals/:id` — soft-delete.
- `POST /v1/goals/:id/contributions` — registrar aporte (positivo o negativo).
- `GET /v1/goals/:id/contributions` — historial de aportes.
- `POST /v1/goals/:id/abandon` — abandonar.
- `POST /v1/goals/:id/reactivate` — body `{ newDeadline, keepBalance: boolean }`.
- **Campos derivados de solo lectura** en cada meta de la respuesta: `currentAmount`, `remainingAmount`, `progressPercent`, `isAchieved`, `isOverdue`, `status`. El frontend nunca recalcula reglas de negocio.
- Versionado `/v1` desde el día 1.

### Módulos
Módulos profundos (lógica pura, interfaz simple y testeable, raramente cambian):
- **`GoalCalculator`**: dado un objetivo + aportes, calcula `currentAmount`, `remainingAmount`, `progressPercent`, `isAchieved`, `isOverdue`.
- **`GoalSorter`**: ordena la lista de activos (vencidas arriba → `deadline` asc → `created_at`).
- **`ContributionPolicy`**: valida un aporte (≠0, piso en 0, meta no eliminada) y determina qué confirmaciones exige.
- **`GoalTransitions`**: decide los efectos de reactivar (conservar saldo vs desde cero → asiento compensatorio) y abandonar.

Capas finas: `GoalsService`/`ContributionsService` (orquestan dominio + persistencia en transacción), `GoalsRepository` (Postgres), controllers HTTP `/v1` (DTOs + validación de entrada).

Frontend: `api-client` tipado, hooks TanStack Query con optimistic updates, componentes `GoalList`/`GoalCard`/`ProgressBar`/`ContributionForm`/`ConfirmModal`, vistas Activos/Logrados/Abandonadas.

### Tiempo real
"Tiempo real" = **optimistic UI local** (TanStack Query actualiza la barra al instante y reconcilia con la respuesta). Sin WebSockets/SSE en Fase 1.

## Decisiones de testing

**Qué hace un buen test**: prueba el comportamiento externo observable de un módulo a través de su interfaz pública, no sus detalles de implementación. Un buen test sobrevive a un refactor interno y solo falla si cambia el contrato. Los módulos puros de dominio son ideales para esto porque no requieren mocks de infraestructura.

**Módulos que se prueban (TDD, tests unitarios estrictos)** — los 4 módulos profundos puros:
- **`GoalCalculator`**: progreso, restante, `isAchieved` en el límite exacto (`current == target`), `isOverdue` según fecha, casos con aportes negativos.
- **`GoalSorter`**: vencidas al tope, orden por fecha, empates con desempate determinista, estabilidad.
- **`ContributionPolicy`**: rechazo de monto 0, piso en 0 (rechaza el aporte que dejaría saldo negativo), detección de qué acciones exigen confirmación.
- **`GoalTransitions`**: reactivar conservando saldo (no toca ledger), reactivar desde cero (genera asiento compensatorio correcto), abandonar.

**Tests de integración (pocos, de flujo)**:
- Registrar un aporte actualiza `current_amount` cacheado dentro de la misma transacción (consistencia ledger ↔ total).
- Reactivar desde cero inserta el asiento compensatorio y deja el saldo en 0.
- Culminación derivada: al cruzar el objetivo la meta sale de la lista de activos.

**Sin tests en Fase 1**: frontend (la lógica de negocio vive en el backend; el front solo orquesta llamadas y UI).

## Fuera de alcance

- Autenticación/gestión de usuarios propia (delegada al ecosistema futuro).
- Conversión entre monedas, tasas de cambio y totales consolidados multi-divisa.
- Sincronización en tiempo real entre dispositivos (WebSockets/SSE).
- Notificaciones o recordatorios de vencimiento.
- Internacionalización (i18n): la UI es solo en español.
- Integración real con módulos de ingresos/gastos del ecosistema financiero.
- Paginación de la lista de activos (se trae completa, con tope de seguridad).
- Tests unitarios de frontend.
- Analítica/reportes sobre el historial.

## Notas adicionales

- El espíritu transversal del producto es la **seguridad de los datos financieros**: ledger inmutable, soft-delete en vez de borrado físico, confirmaciones en acciones sustanciales, aritmética decimal exacta.
- Toda regla de negocio (derivados, piso en 0, transiciones) vive en un único lugar: el backend. El frontend nunca la duplica.
- Orden sugerido de construcción (alimentará el desglose en issues): esquema de BD → módulos puros de dominio (con TDD) → API CRUD de metas → aportes/ledger + total cacheado → transiciones de estado (reactivar/abandonar) → frontend (dashboard, secciones, optimistic UI).
