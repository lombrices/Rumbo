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

`npm run db:setup -- --reset` borra el esquema y lo vuelve a crear (solo desarrollo). Úsalo también cuando cambie `001_create_database_completo.sql` (por ejemplo, al llegar las tablas de usuarios y progreso, o la de lecciones terminadas de la etapa 3).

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
- **El backend falla con `relation "lesson_completions" does not exist`** (o el camino da error al terminar una lección): tu base es de antes de la etapa 3. Ejecuta `npm run db:setup -- --reset` en `backend/` (borra el progreso guardado).
- **La página de países o de la lección muestra un error**: el mensaje indica la URL del backend que intentó usar. Comprueba que el backend esté corriendo en esa dirección (por defecto `http://localhost:3001`) o cambia `API_URL` en `frontend/.env.local`.

## Qué se puede probar

- `/`: inicio con el juego: eliges un continente y entras a su camino. Arriba a la derecha, **Iniciar sesión** lleva a `/entrar`.
- `/camino/<continente>`: el camino de lecciones, estilo Duolingo. Cada región es una unidad (Norte de Europa, Caribe...). Dentro de cada unidad vienen primero las lecciones de **elegir** (hasta 5 países; cada uno sale en "país → capital" y en "capital → país") y después las de **escribir** (hasta 10 países). Los países van de mayor a menor superficie.
  - **Con cuenta**: las lecciones se abren en orden; terminar una abre la siguiente, también en la unidad que sigue. Si tienes capitales por repasar, arriba aparece **Repasar (N capitales)**.
  - **Sin cuenta**: todas las lecciones están abiertas, pero el avance no se guarda (la página lo avisa).
- `/camino/<continente>/<lección>` (por ejemplo `/camino/europa/europa-norte-elegir-1`): una lección. Teclas 1-4 para responder en opción múltiple y Enter para continuar. Lo que fallas vuelve al final de la misma lección hasta que lo aciertes.
- **Escribir la capital**: se aceptan respuestas sin tildes ni mayúsculas, sin espacios ("buenosaires"), las variantes ("Kyiv") y cualquier capital del país ("La Paz" en Bolivia). Con un error de tipeo sale "¡Casi!" con la forma correcta, y cuenta como acierto. "No lo sé" muestra la respuesta.
- `/repaso/<continente>`: lección de repaso con la repetición inteligente.
- `/entrar`: entrar con Google o jugar como invitado (sin guardar el progreso; la página lo advierte).
- **Con cuenta de Google**: cada respuesta se guarda en PostgreSQL y cada país tiene un dominio de 0 a 5. Acertar a la primera sube un nivel y aleja el próximo repaso (10 minutos, 1, 3, 7 y 21 días); fallar baja dos niveles y deja el país para repasar ya. El repaso trae primero hasta 6 capitales pendientes (marcadas "Repaso") y el resto son países nuevos.
- `/paises`: lista completa de países para revisar los datos.

API del backend:

- `GET /countries`, `GET /continents`.
- `GET /lessons/path?continent=europa`: unidades y lecciones del continente, con el estado de cada una (con sesión) y cuántos repasos hay pendientes.
- `GET /lessons/path/<lección>`: una partida de esa lección del camino. Con sesión, responde 403 si todavía está bloqueada.
- `GET /lessons/quiz?continent=europa`: una lección de repaso. Con sesión, los países salen según tu dominio; sin sesión, al azar. Las opciones incorrectas salen primero de la misma región.
- `POST /lessons/answers`: corrige el primer intento de una pregunta (opción múltiple o escrita) en el servidor. Con sesión, además lo guarda y devuelve el nuevo dominio del país.
- `POST /lessons/completions` (con sesión): marca una lección del camino como terminada.
- `GET /auth/google` y `GET /auth/google/callback` (login), `GET /auth/me`, `POST /auth/logout`.

## Datos de países

- Esquema: `backend/src/database/migrations/001_create_database_completo.sql` es la fuente de verdad de la base de datos.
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
