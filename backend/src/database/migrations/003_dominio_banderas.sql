-- Modo Banderas: answers acepta 'flag-to-country' y las banderas tienen su
-- propio dominio, aparte del de las capitales (country_mastery).
-- No cambia ninguna fila.

ALTER TABLE answers
  DROP CONSTRAINT answers_question_type_check,
  ADD CONSTRAINT answers_question_type_check
    CHECK (question_type IN
      ('country-to-capital', 'capital-to-country', 'map', 'write-capital', 'flag-to-country'));

-- Mismas columnas y reglas que country_mastery.
CREATE TABLE flag_mastery (
  user_id           UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  country_id        SMALLINT    NOT NULL REFERENCES countries (id) ON DELETE CASCADE,
  level             SMALLINT    NOT NULL CHECK (level BETWEEN 0 AND 5),
  -- Desde cuándo toca repasarla.
  due_at            TIMESTAMPTZ NOT NULL,
  correct_count     INTEGER     NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  wrong_count       INTEGER     NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  last_answered_at  TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, country_id)
);

CREATE TRIGGER flag_mastery_set_updated_at BEFORE UPDATE ON flag_mastery
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
