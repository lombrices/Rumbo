# Rumbo

Juego web para aprender las capitales de los 197 países del mundo, con un camino de lecciones por continente y un mapa que se colorea según lo que sabes.

- `frontend/`: Next.js + React + TypeScript.
- `backend/`: NestJS + TypeScript + PostgreSQL.

## Puesta en marcha

Requisitos: Node.js 22 y Docker (o un PostgreSQL 16 propio).

```bash
docker compose up -d                 # PostgreSQL con las bases rumbo y rumbo_test

cd backend
cp .env.example .env
npm install
npm run db:setup                     # crea el esquema y carga los 197 países
npm run start:dev                    # API en http://localhost:3001

cd ../frontend
cp .env.example .env.local
npm install
npm run dev                          # web en http://localhost:3000/paises
```

`npm run db:setup -- --reset` borra el esquema y lo vuelve a crear (solo desarrollo).

## Datos de países

- Esquema: `backend/src/database/migrations/001_create_database_completo.sql` es la fuente de verdad de la base de datos.
- Curación manual (capitales en español, variantes aceptadas, regiones, nombres corregidos): `backend/scripts/countries-curation.ts`.
- `npm run data:build` (en `backend/`) combina la curación con las fuentes y genera `backend/src/database/seeds/countries.json`, que es lo que carga el seed. Después de cambiar la curación, ejecuta `data:build` y `db:seed`.

## Tests

En `backend/`:

- `npm test`: valida el dataset (197 países, capitales, variantes, banderas y formas del mapa) y la lógica del servicio.
- `npm run test:e2e`: levanta la API contra PostgreSQL real (`TEST_DATABASE_URL`, base desechable).
- `npm run lint` y `npm run typecheck`.

En `frontend/`: `npm run lint`, `npm run typecheck` y `npm run build`.

## Atribución y licencias de datos

- Países, códigos, nombres en español, coordenadas y área: [mledoze/countries](https://github.com/mledoze/countries), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). La base derivada (`countries.json`, con la curación de Rumbo) se comparte bajo la misma licencia.
- Formas del mapa: [world-atlas](https://github.com/topojson/world-atlas) (ISC), con datos de [Natural Earth](https://www.naturalearthdata.com/) (dominio público).
- Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
