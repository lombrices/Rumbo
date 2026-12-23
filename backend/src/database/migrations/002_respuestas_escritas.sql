-- Modo Escribir: answers acepta también las respuestas escritas ('write-capital').
-- Solo amplía los valores permitidos; no cambia ninguna fila.

ALTER TABLE answers
  DROP CONSTRAINT answers_question_type_check,
  ADD CONSTRAINT answers_question_type_check
    CHECK (question_type IN ('country-to-capital', 'capital-to-country', 'map', 'write-capital'));
