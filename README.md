# Metas de Ahorro — Microservicio

Microservicio API-first (NestJS + PostgreSQL) y SPA (React + Vite) para gestionar
metas de ahorro: crear metas, registrar aportes a un ledger inmutable y seguir el
progreso. Ver la fuente de verdad del producto en [`issues/prd.md`](issues/prd.md).

## Estructura (monorepo npm workspaces)

```
backend/    NestJS + TypeScript + pg. API /v1, dominio puro y migraciones SQL.
frontend/   React + Vite + TanStack Query + Tailwind. SPA responsiva.
issues/     Cortes de trabajo (issues) y PRD.
```

El **dominio puro** vive en `backend/src/domain/` (módulos profundos, sin
dependencias de framework ni BD): `GoalCalculator`, `money`, validación. Es la
única fuente de las reglas de negocio; el frontend nunca las recalcula.

## Requisitos

- Node.js >= 22.18 (usa el ejecutor de tests y el stripping de TypeScript)
- PostgreSQL 13+

## Puesta en marcha

```bash
npm install                       # instala backend y frontend (workspaces)

# Backend
cp backend/.env.example backend/.env   # ajustar DATABASE_URL
npm run migrate --workspace backend    # aplica migraciones SQL
npm run dev:backend                     # API en http://localhost:3000

# Frontend (otra terminal)
npm run dev:frontend                    # SPA en http://localhost:5173
```

## Feedback loops

```bash
npm run test        # tests unitarios del dominio (node test runner vía tsx)
npm run typecheck   # type-check de backend y frontend
```

## API (corte actual)

- `POST /v1/goals` — crear meta `{ name, targetAmount, currency, deadline }`.
- `GET  /v1/goals?status=active` — listar metas activas del usuario.

El `user_id` se inyecta vía la cabecera `x-user-id` (autenticación delegada;
valor de desarrollo por defecto si falta). El dinero se intercambia como string
decimal (`"1234.56"`), nunca como float.
