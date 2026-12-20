# Rumbo

Juego web para aprender las capitales de los 197 países del mundo, con un camino de lecciones por continente y un mapa que se colorea según lo que sabes.

- `frontend/`: Next.js + React + TypeScript.
- `backend/`: NestJS + TypeScript + PostgreSQL.

## Puesta en marcha

Requisitos: Node.js 22 y Docker (o un PostgreSQL 16 propio).

```bash
docker compose up -d                 # PostgreSQL en el puerto 5433, con las bases rumbo y rumbo_test

cd backend
cp .env.example .env
npm install
npm run db:setup                     # crea el esquema y carga los 197 países
npm run start:dev                    # API en http://localhost:3001

cd ../frontend
cp .env.example .env.local
npm install
npm run dev                          # web en http://localhost:3000
```

`npm run db:setup -- --reset` borra el esquema y lo vuelve a crear (solo desarrollo).

### Si algo falla

- **El backend no arranca y dice que no puede conectar con PostgreSQL**: la base no está corriendo. Ejecuta `docker compose up -d` en la raíz del repo y revisa que `DATABASE_URL` en `backend/.env` apunte a ella.
- **`password authentication failed for user "rumbo"`**: el backend está hablando con otro PostgreSQL (por ejemplo, uno instalado en tu computador en el puerto 5432). El de Docker usa el puerto 5433: revisa que `DATABASE_URL` en `backend/.env` diga `localhost:5433`.
- **El backend dice que falta el esquema de Rumbo**: ejecuta `npm run db:setup` en `backend/`.
- **La web abre en otro puerto (3002, por ejemplo)**: Next.js usa el siguiente puerto libre si el 3000 está ocupado. Usa la dirección que muestra la terminal del frontend.
- **La página de países o de la lección muestra un error**: el mensaje indica la URL del backend que intentó usar. Comprueba que el backend esté corriendo en esa dirección (por defecto `http://localhost:3001`) o cambia `API_URL` en `frontend/.env.local`.

## Qué se puede probar

- `/leccion`: elige un continente y juega una lección de 10 preguntas de opción múltiple (país → capital con la bandera, y capital → país con banderas en las opciones). Teclas 1-4 para responder y Enter para continuar.
- `/paises`: lista completa de países para revisar los datos.

API del backend: `GET /countries`, `GET /continents` y `GET /lessons/quiz?continent=europa` (una lección nueva con países al azar; las opciones incorrectas salen primero de la misma región).

## Datos de países

- Esquema: `backend/src/database/migrations/001_create_database_completo.sql` es la fuente de verdad de la base de datos.
- Curación manual (capitales en español, variantes aceptadas, regiones, nombres corregidos): `backend/scripts/countries-curation.ts`.
- `npm run data:build` (en `backend/`) combina la curación con las fuentes y genera `backend/src/database/seeds/countries.json`, que es lo que carga el seed. Después de cambiar la curación, ejecuta `data:build` y `db:seed`.

## Tests

En `backend/`:

- `npm test`: valida el dataset (197 países, capitales, variantes, banderas y formas del mapa), el motor de preguntas y la lógica de los servicios.
- `npm run test:e2e`: levanta la API contra PostgreSQL real (`TEST_DATABASE_URL`, base desechable; los archivos corren uno a la vez porque cada uno recrea el esquema).
- `npm run lint` y `npm run typecheck`.

En `frontend/`: `npm run lint`, `npm run typecheck` y `npm run build`.

## Atribución y licencias de datos

- Países, códigos, nombres en español, coordenadas y área: [mledoze/countries](https://github.com/mledoze/countries), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). La base derivada (`countries.json`, con la curación de Rumbo) se comparte bajo la misma licencia.
- Formas del mapa: [world-atlas](https://github.com/topojson/world-atlas) (ISC), con datos de [Natural Earth](https://www.naturalearthdata.com/) (dominio público).
- Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
