-- Rumbo: estructura completa de la base de datos.
-- Este archivo es la fuente de verdad del esquema.
-- Etapa 0: catálogo geográfico (continentes, regiones, países y capitales).
-- Etapa 2: cuentas (login con Google), sesiones y progreso de cada jugador.
-- Etapa 3: camino de lecciones (lecciones terminadas) y preguntas de escribir.

BEGIN;

CREATE TABLE continents (
  id          SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        TEXT        NOT NULL UNIQUE,
  name        TEXT        NOT NULL,
  sort_order  SMALLINT    NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Regiones de juego dentro de cada continente; cada una será una unidad del camino.
CREATE TABLE regions (
  id            SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  continent_id  SMALLINT    NOT NULL REFERENCES continents (id) ON DELETE RESTRICT,
  code          TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL,
  sort_order    SMALLINT    NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX regions_continent_id_idx ON regions (continent_id);

CREATE TABLE countries (
  id             SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  region_id      SMALLINT      NOT NULL REFERENCES regions (id) ON DELETE RESTRICT,
  iso_alpha3     CHAR(3)       NOT NULL UNIQUE CHECK (iso_alpha3 ~ '^[A-Z]{3}$'),
  -- También es el código de la bandera en flag-icons (en minúsculas).
  iso_alpha2     CHAR(2)       NOT NULL UNIQUE CHECK (iso_alpha2 ~ '^[A-Z]{2}$'),
  iso_numeric    CHAR(3)       UNIQUE CHECK (iso_numeric ~ '^[0-9]{3}$'),
  name           TEXT          NOT NULL UNIQUE,
  official_name  TEXT          NOT NULL,
  latitude       NUMERIC(8, 5) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude      NUMERIC(8, 5) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  area_km2       NUMERIC(12, 2) NOT NULL CHECK (area_km2 > 0),
  -- Id de la forma en world-atlas countries-50m. NULL: sin forma a esa escala (se dibuja como punto).
  map_shape_id   TEXT          UNIQUE,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX countries_region_id_idx ON countries (region_id);

-- Un país puede tener varias capitales (Bolivia, Sudáfrica...); todas valen como respuesta.
CREATE TABLE capitals (
  id                 SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  country_id         SMALLINT    NOT NULL REFERENCES countries (id) ON DELETE CASCADE,
  name               TEXT        NOT NULL,
  is_primary         BOOLEAN     NOT NULL DEFAULT false,
  sort_order         SMALLINT    NOT NULL,
  -- Otras formas aceptadas al escribir ("Kyiv" para "Kiev").
  accepted_variants  TEXT[]      NOT NULL DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (country_id, name),
  UNIQUE (country_id, sort_order)
);

CREATE UNIQUE INDEX capitals_one_primary_per_country_idx
  ON capitals (country_id) WHERE is_primary;

-- Jugadores. El email se guarda en minúsculas.
CREATE TABLE users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        NOT NULL UNIQUE CHECK (email = lower(email)),
  display_name  TEXT        NOT NULL,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cuentas externas con las que entra cada jugador (por ahora, solo Google).
CREATE TABLE auth_identities (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id           UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  provider          TEXT        NOT NULL CHECK (provider IN ('google')),
  -- Id estable del jugador en el proveedor ("sub" en Google).
  provider_user_id  TEXT        NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_user_id),
  UNIQUE (user_id, provider)
);

-- Sesiones de la cookie. Solo se guarda el SHA-256 del token, nunca el token.
CREATE TABLE user_sessions (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash  BYTEA       NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX user_sessions_user_id_idx ON user_sessions (user_id);

-- Dominio de cada par país-capital por jugador, para la repetición inteligente.
CREATE TABLE country_mastery (
  user_id           UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  country_id        SMALLINT    NOT NULL REFERENCES countries (id) ON DELETE CASCADE,
  level             SMALLINT    NOT NULL CHECK (level BETWEEN 0 AND 5),
  -- Desde cuándo toca repasarlo.
  due_at            TIMESTAMPTZ NOT NULL,
  correct_count     INTEGER     NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  wrong_count       INTEGER     NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  last_answered_at  TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, country_id)
);

-- Historial de respuestas (primer intento de cada país en cada lección).
CREATE TABLE answers (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  country_id     SMALLINT    NOT NULL REFERENCES countries (id) ON DELETE CASCADE,
  lesson_id      UUID        NOT NULL,
  question_type  TEXT        NOT NULL
                 CHECK (question_type IN ('country-to-capital', 'capital-to-country', 'write-capital')),
  correct        BOOLEAN     NOT NULL,
  answered_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Reenviar la misma respuesta no la cuenta dos veces.
  UNIQUE (user_id, lesson_id, country_id)
);

CREATE INDEX answers_user_id_answered_at_idx ON answers (user_id, answered_at);

-- Lecciones del camino que cada jugador terminó; desbloquean la siguiente.
CREATE TABLE lesson_completions (
  user_id       UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- Lección del camino: "<región>-elegir-<n>" o "<región>-escribir-<n>".
  lesson_key    TEXT        NOT NULL CHECK (lesson_key ~ '^[a-z0-9-]+-(elegir|escribir)-[0-9]+$'),
  -- Primera vez que la terminó.
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_key)
);

CREATE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER continents_set_updated_at BEFORE UPDATE ON continents
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER regions_set_updated_at BEFORE UPDATE ON regions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER countries_set_updated_at BEFORE UPDATE ON countries
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER capitals_set_updated_at BEFORE UPDATE ON capitals
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER auth_identities_set_updated_at BEFORE UPDATE ON auth_identities
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER country_mastery_set_updated_at BEFORE UPDATE ON country_mastery
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
