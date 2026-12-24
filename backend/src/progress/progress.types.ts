import type {
  ChoiceQuestionType,
  QuestionType,
} from '../lessons/quiz.types.js';

/** Lo que se aprende de cada país: su capital y su bandera tienen dominios separados. */
export const MASTERY_TOPICS = ['capital', 'flag'] as const;
export type MasteryTopic = (typeof MASTERY_TOPICS)[number];

/** A qué dominio suma cada tipo de pregunta. */
export function masteryTopicOf(questionType: QuestionType): MasteryTopic {
  return questionType === 'flag-to-country' ? 'flag' : 'capital';
}

/** Cuerpo de POST /progress/answers: el primer intento de una pregunta. */
export interface AnswerInput {
  lessonId: string;
  /** País por el que se preguntó. */
  isoAlpha3: string;
  questionType: ChoiceQuestionType;
  /** Opción elegida o país tocado en el mapa (código ISO alpha-3 del país al que corresponde). */
  chosenOptionId: string;
}

/** Primer intento ya corregido, listo para guardar. */
export interface GradedAnswer {
  lessonId: string;
  isoAlpha3: string;
  questionType: QuestionType;
  correct: boolean;
}

/** Dominio de un país que el jugador ya respondió alguna vez. */
export interface CountryProgressDto {
  isoAlpha3: string;
  /** Nivel de dominio, de 0 a 5. */
  level: number;
  /** Ya le toca repasarlo. */
  isDue: boolean;
  /** Primeros intentos acertados. */
  correctCount: number;
  /** Todos los primeros intentos, acertados o no. */
  answerCount: number;
}

export interface AnswerResultDto {
  isoAlpha3: string;
  correct: boolean;
  /** Nivel de dominio tras la respuesta, de 0 a 5. */
  level: number;
  /** Desde cuándo toca repasar el país (ISO 8601). */
  dueAt: string;
}
