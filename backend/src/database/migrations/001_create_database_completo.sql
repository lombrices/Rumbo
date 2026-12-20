-- Rumbo: estructura completa de la base de datos.
-- Este archivo es la fuente de verdad del esquema.
-- Etapa 0: catálogo geográfico (continentes, regiones, países y capitales).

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

COMMIT;
