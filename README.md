# Rumbo

Juego web para aprender las capitales y las banderas de los 197 países del mundo, con lecciones por continente sobre un globo terráqueo que se colorea según lo que sabes.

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

`npm run db:setup` se puede repetir: aplica solo las migraciones que falten y conserva los datos. `npm run db:setup -- --reset` borra todo y empieza de cero; solo funciona en una base local.

### Cambios en la base de datos

Las migraciones están en `backend/src/database/migrations/` y la tabla `schema_migrations` anota cuáles ya tiene cada base.

- Para cambiar el esquema, crea un archivo nuevo con el número siguiente (`002_...sql`), sin `BEGIN` ni `COMMIT`. No edites uno ya aplicado: las bases existentes no lo volverían a ejecutar.
- `npm run db:migrate` aplica lo pendiente. Si algo falla, la base queda como estaba.
- Una base creada antes de que existiera este registro se reconoce sola y conserva sus datos.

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

  Si dice que alguna fila no cumple, tu base tiene respuestas de la prueba de escribir capitales: agrega `'write-capital'` a la lista.
- **"No se pudo revisar tu respuesta" en el modo Escribir, con sesión iniciada** (`answers_question_type_check`): a tu base le falta la migración 002. Ejecuta `npm run db:migrate` en `backend/`; conserva tus datos.
- **Las respuestas de Banderas no se guardan, o `/progreso?ver=banderas` falla** (`relation "flag_mastery" does not exist`): a tu base le falta la migración 003. Ejecuta `npm run db:migrate` en `backend/`; conserva tus datos.
- **La página de países o de la lección muestra un error**: el mensaje indica la URL del backend que intentó usar. Comprueba que el backend esté corriendo en esa dirección (por defecto `http://localhost:3001`) o cambia `API_URL` en `frontend/.env.local`.

## Publicar en Vercel

La web y la API van en **un solo proyecto** de Vercel y con una sola dirección (`vercel.json`, con [Vercel Services](https://vercel.com/docs/services), que está en beta). Así la cookie de sesión funciona sin configurar nada más. Desde internet solo se llega a la web y al login; el resto de la API es interna.

### 1. Crear la base en Neon

1. Entra en [console.neon.tech](https://console.neon.tech), crea un proyecto y elige la región **AWS US East 1 (N. Virginia)**, la misma que usa Vercel por defecto.
2. Pulsa **Connect**. Necesitas dos direcciones de la misma base:
   - **Directa** (con *Connection pooling* desactivado): para crear las tablas desde tu computador.
   - **Con pool** (activado; su host lleva `-pooler`): para Vercel.

Las dos incluyen la contraseña: no las compartas ni las subas al repositorio.

### 2. Crear las tablas y cargar los países

Desde tu computador, con la dirección **directa** entre comillas simples:

```bash
cd backend
npm install
DATABASE_URL='pega-aquí-la-dirección-directa' npm run db:setup
```

Debe terminar con `Países cargados.`

### 3. Crear el proyecto en Vercel

1. En [vercel.com/new](https://vercel.com/new), importa el repositorio y deja la carpeta raíz (**Root Directory**) en la raíz del repo, no en `frontend`.
2. Agrega estas variables de entorno, solo para **Production**:

   | Variable | Valor |
   | --- | --- |
   | `DATABASE_URL` | La dirección de Neon **con pool** |
   | `GOOGLE_CLIENT_ID` | El mismo de `backend/.env` |
   | `GOOGLE_CLIENT_SECRET` | El mismo de `backend/.env` |

3. Pulsa **Deploy** y copia la dirección de producción (por ejemplo, `https://rumbo.vercel.app`).

No hace falta definir `API_URL`, `FRONTEND_ORIGIN` ni `GOOGLE_CALLBACK_URL`: salen de Vercel. Comprueba que en las variables del proyecto esté marcado el acceso a **System Environment Variables**.

### 4. Permitir el login desde esa dirección

En [Google Auth Platform](https://console.cloud.google.com/auth/clients):

1. En **Clientes**, abre el cliente de Rumbo y agrega, sin borrar los de `localhost`:
   - Origen autorizado: `https://TU-DIRECCIÓN`
   - URI de redireccionamiento: `https://TU-DIRECCIÓN/auth/google/callback`
2. En **Información de la marca**, completa la página principal (`https://TU-DIRECCIÓN`) y la política de privacidad (`https://TU-DIRECCIÓN/privacidad`). Google las exige para publicar.
3. En **Audiencia**, publica la app. Mientras esté en prueba, solo entran los correos de la lista de usuarios de prueba.

### Después de publicar

- Cada cambio en `main` se publica solo. Si trae una migración, ejecútala **antes** de mandarlo a `main`: `DATABASE_URL='dirección-directa' npm run db:migrate`.
- Las vistas previas de los pull requests no cargan el juego, porque la base solo está configurada para producción. Así una prueba no toca datos reales.
- Si cambias a un dominio propio, agrega ese dominio en Google igual que en el paso 4 y vuelve a desplegar.
- **La web abre pero el juego no carga**: revisa **Logs** en Vercel. Casi siempre falta `DATABASE_URL` o el paso 2.

## Qué se puede probar

- `/leccion/<continente>` (Trivia): una lección de 10 preguntas de opción múltiple (país → capital con la bandera, y capital → país con banderas en las opciones). Al responder, el globo vuela al país. Teclas 1-4 para responder y Enter para continuar. Lo que fallas vuelve al final de la misma lección hasta que lo aciertes.
- `/mapa/<continente>` (Mapa): 10 preguntas del tipo "¿Dónde está Budapest?". Tocas el país en el globo y confirmas con **Comprobar**; si fallas, ves a cuántos kilómetros quedaste y hacia dónde estaba. El globo se gira arrastrándolo y se acerca con dos dedos, la rueda o los botones; con el teclado, flechas, + y −, y Enter elige el país del centro. Los países muy chicos llevan un punto. Lo fallado también vuelve al final, y el resultado suma los kilómetros de desvío.
- `/escribir/<continente>` (Escribir): 10 preguntas en las que escribes la capital. No importan mayúsculas, tildes, puntuación ni espacios, vale cualquier capital oficial del país y un error de tipeo cuenta como acierto con aviso (salvo que lo escrito sea la capital de otro país: "Praga" no vale por "Praia"). **No lo sé** muestra la respuesta. Lo fallado también vuelve al final.
- `/banderas/<continente>` (Banderas): 10 preguntas en las que ves una bandera y eliges el país entre 4 opciones. Mismas teclas que en Trivia, y lo fallado también vuelve al final.
- `/`: inicio con el juego: eliges el modo (Trivia, Mapa, Escribir o Banderas) y el continente, con los botones o girando el globo, y empiezas. Arriba a la derecha, **Mi mundo** lleva a `/progreso` y **Entrar**, a `/entrar`.
- `/progreso` (Mi mundo, con cuenta): el globo, o el mundo desplegado en gajos si la pantalla es ancha, coloreado según lo que sabes de cada capital o, en la pestaña **Banderas** (`?ver=banderas`), de cada bandera: celeste si está por conocer (0 puntos de dominio), blanco si lo conoces (1 a 4) y amarillo si lo dominas (5). El borde coral marca lo que toca repasar. Al tocar o buscar un país se ven su bandera, su capital, su dominio y cuántas veces acertaste a la primera. También muestra cuánto conoces y dominas del mundo y de cada continente.
- `/entrar`: entrar con Google o jugar como invitado (sin guardar el progreso; la página lo advierte).
- **Con cuenta de Google**: cada respuesta se guarda en PostgreSQL y cada país tiene un dominio de 0 a 5 para su capital (Trivia, Mapa y Escribir suman al mismo) y otro, aparte, para su bandera. Acertar a la primera sube un nivel y aleja el próximo repaso (10 minutos, 1, 3, 7 y 21 días); fallar baja dos niveles y deja el país para repasar ya. Las lecciones siguientes traen primero hasta 6 repasos pendientes (marcados "Repaso") y el resto son países nuevos.
- `/privacidad`: qué datos se guardan y cómo pedir que se borren. Actualízala si cambia lo que se guarda.
- `/paises`: lista completa de países para revisar los datos.

API del backend:

- `GET /countries`, `GET /continents`.
- `GET /lessons/quiz?continent=europa`: una lección nueva. Con sesión, los países salen según tu dominio; sin sesión, al azar. Las opciones incorrectas salen primero de la misma región.
- `GET /lessons/map?continent=europa`: una lección de Mapa, con el mismo criterio para elegir países.
- `GET /lessons/write?continent=europa`: una lección de Escribir, con el mismo criterio.
- `GET /lessons/flags?continent=europa`: una lección de Banderas; con sesión, los países salen según tu dominio de las banderas.
- `POST /lessons/write/answers`: corrige una capital escrita. Con sesión, guarda el primer intento y devuelve el nuevo dominio.
- `POST /progress/answers` (con sesión): guarda el primer intento de una pregunta de Trivia, Mapa o Banderas y devuelve el nuevo dominio del país. El acierto se decide en el servidor.
- `GET /progress` (con sesión; `?topic=flag` para las banderas): el dominio de cada país que ya respondiste, cuántas veces acertaste y si te toca repasarlo.
- `GET /auth/google` y `GET /auth/google/callback` (login), `GET /auth/me`, `POST /auth/logout`.

## Datos de países

- Esquema: `backend/src/database/migrations/` es la fuente de verdad de la base de datos (`001_create_database_completo.sql` y las migraciones que le sigan).
- Encuadre de cada continente en el globo: `frontend/src/lib/globe/frames.ts`.
- Curación manual (capitales en español, variantes aceptadas, regiones, nombres corregidos): `backend/scripts/countries-curation.ts`.
- `npm run data:build` (en `backend/`) combina la curación con las fuentes y genera `backend/src/database/seeds/countries.json`, que es lo que carga el seed. Después de cambiar la curación, ejecuta `data:build` y `db:seed`.

## Globo y colores

- El globo se dibuja en un `<canvas>` con código propio (`frontend/src/components/globe/`). Las formas de los países llegan de `/globo.json`, que se genera al compilar a partir de `world-atlas`.
- Los colores están en `frontend/src/app/globals.css`. Los del globo están también en `frontend/src/components/globe/palette.ts`, porque el lienzo no lee variables de CSS: si cambias uno, cambia los dos.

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
