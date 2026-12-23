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

`npm run db:setup -- --reset` borra el esquema y lo vuelve a crear (solo desarrollo). Úsalo también cuando cambie `001_create_database_completo.sql` (por ejemplo, al llegar las tablas de usuarios y progreso).

### Login con Google

Sin credenciales de Google la API arranca igual y se puede jugar sin cuenta, pero no se guarda el progreso.

1. En [console.cloud.google.com](https://console.cloud.google.com) crea un proyecto (por ejemplo, "Rumbo").
2. Abre **Google Auth Platform** y pulsa **Comenzar**: nombre de la app, correo de soporte, audiencia **Externa**.
3. En **Audiencia**, agrega tu correo como usuario de prueba.
4. En **Clientes**, crea un cliente de tipo **Aplicación web** con:
   - Origen autorizado: la URL de la web (`http://localhost:3000`, o `http://localhost:3002` si Next.js abre en ese puerto).
   - URI de redireccionamiento: `http://localhost:3001/auth/google/callback`.
5. En `backend/.env`, completa `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, y deja `FRONTEND_ORIGIN` con la URL de la web (después del login, el backend vuelve ahí).

La sesión es una cookie `httpOnly` (`rumbo_session`) que crea el backend; en la base solo se guarda su hash.

### Si algo falla

- **El backend no arranca y dice que no puede conectar con PostgreSQL**: la base no está corriendo. Ejecuta `docker compose up -d` en la raíz del repo y revisa que `DATABASE_URL` en `backend/.env` apunte a ella.
- **`password authentication failed for user "rumbo"`**: el backend está hablando con otro PostgreSQL (por ejemplo, uno instalado en tu computador en el puerto 5432). El de Docker usa el puerto 5433: revisa que `DATABASE_URL` en `backend/.env` diga `localhost:5433`.
- **El backend dice que falta el esquema de Rumbo**: ejecuta `npm run db:setup` en `backend/`.
- **La web abre en otro puerto (3002, por ejemplo)**: Next.js usa el siguiente puerto libre si el 3000 está ocupado. Usa la dirección que muestra la terminal del frontend, y pon esa misma URL en `FRONTEND_ORIGIN` (`backend/.env`) y como origen autorizado en Google.
- **"El login con Google no está configurado"** (HTTP 503 en `/auth/google`): faltan `GOOGLE_CLIENT_ID` o `GOOGLE_CLIENT_SECRET` en `backend/.env`. Reinicia el backend después de agregarlos.
- **Google dice `redirect_uri_mismatch`**: el URI de redireccionamiento del cliente en Google debe ser exactamente `GOOGLE_CALLBACK_URL` (por defecto `http://localhost:3001/auth/google/callback`).
- **Vuelves a `/entrar` con "No se pudo entrar con Google"**: cancelaste el login, tu correo no está en los usuarios de prueba, o la cookie del login venció (hay 10 minutos). La terminal del backend dice el motivo.
- **El backend falla con `relation "users" does not exist`**: tu base es de antes de las cuentas. Ejecuta `npm run db:setup -- --reset` en `backend/`.
- **Las respuestas del Mapa no se guardan** (`answers_question_type_check`): tu base es de antes del modo Mapa. `npm run db:setup -- --reset` la recrea, pero borra tu progreso. Para conservarlo, ejecuta esto en la base:

  ```sql
  ALTER TABLE answers DROP CONSTRAINT answers_question_type_check,
    ADD CONSTRAINT answers_question_type_check
    CHECK (question_type IN ('country-to-capital', 'capital-to-country', 'map'));
  ```
- **La página de países o de la lección muestra un error**: el mensaje indica la URL del backend que intentó usar. Comprueba que el backend esté corriendo en esa dirección (por defecto `http://localhost:3001`) o cambia `API_URL` en `frontend/.env.local`.

## Qué se puede probar

- `/leccion/<continente>` (Trivia): una lección de 10 preguntas de opción múltiple (país → capital con la bandera, y capital → país con banderas en las opciones). Teclas 1-4 para responder y Enter para continuar. Lo que fallas vuelve al final de la misma lección hasta que lo aciertes.
- `/mapa/<continente>` (Mapa): 10 preguntas del tipo "¿Dónde está Budapest?". Tocas el país en el mapa y confirmas con **Comprobar**; si fallas, el mapa va al país correcto. Se acerca con dos dedos, la rueda o los botones, y los países muy chicos llevan un círculo. Lo fallado también vuelve al final.
- `/`: inicio con el juego: eliges el modo (Trivia o Mapa), un continente, y empiezas. Arriba a la derecha, **Iniciar sesión** lleva a `/entrar`.
- `/entrar`: entrar con Google o jugar como invitado (sin guardar el progreso; la página lo advierte).
- **Con cuenta de Google**: cada respuesta se guarda en PostgreSQL y cada país (Trivia y Mapa suman al mismo) tiene un dominio de 0 a 5. Acertar a la primera sube un nivel y aleja el próximo repaso (10 minutos, 1, 3, 7 y 21 días); fallar baja dos niveles y deja el país para repasar ya. Las lecciones siguientes traen primero hasta 6 repasos pendientes (marcados "Repaso") y el resto son países nuevos.
- `/paises`: lista completa de países para revisar los datos.

API del backend:

- `GET /countries`, `GET /continents`.
- `GET /lessons/quiz?continent=europa`: una lección nueva. Con sesión, los países salen según tu dominio; sin sesión, al azar. Las opciones incorrectas salen primero de la misma región.
- `GET /lessons/map?continent=europa`: una lección de Mapa, con el mismo criterio para elegir países.
- `POST /progress/answers` (con sesión): guarda el primer intento de una pregunta y devuelve el nuevo dominio del país. El acierto se decide en el servidor.
- `GET /auth/google` y `GET /auth/google/callback` (login), `GET /auth/me`, `POST /auth/logout`.

## Datos de países

- Esquema: `backend/src/database/migrations/001_create_database_completo.sql` es la fuente de verdad de la base de datos.
- Encuadre de cada continente en el modo Mapa: `frontend/src/lib/map/frames.ts`.
- Curación manual (capitales en español, variantes aceptadas, regiones, nombres corregidos): `backend/scripts/countries-curation.ts`.
- `npm run data:build` (en `backend/`) combina la curación con las fuentes y genera `backend/src/database/seeds/countries.json`, que es lo que carga el seed. Después de cambiar la curación, ejecuta `data:build` y `db:seed`.

## Tests

En `backend/`:

- `npm test`: valida el dataset (197 países, capitales, variantes, banderas y formas del mapa), el motor de preguntas, las reglas de dominio y la lógica de los servicios.
- `npm run test:e2e`: levanta la API contra PostgreSQL real (`TEST_DATABASE_URL`, base desechable; los archivos corren uno a la vez porque cada uno recrea el esquema).
- `npm run lint` y `npm run typecheck`.

En `frontend/`: `npm run lint`, `npm run typecheck` y `npm run build`.

## Atribución y licencias de datos

- Países, códigos, nombres en español, coordenadas y área: [mledoze/countries](https://github.com/mledoze/countries), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). La base derivada (`countries.json`, con la curación de Rumbo) se comparte bajo la misma licencia.
- Formas del mapa: [world-atlas](https://github.com/topojson/world-atlas) (ISC), con datos de [Natural Earth](https://www.naturalearthdata.com/) (dominio público).
- Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
