import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants.js';
import type { MasteryState } from './mastery-rules.js';
import {
  masteryTopicOf,
  type GradedAnswer,
  type MasteryTopic,
} from './progress.types.js';

const MASTERY_TABLES: Record<MasteryTopic, string> = {
  capital: 'country_mastery',
  flag: 'flag_mastery',
};

/** Dominio de un país con el historial de primeros intentos. */
export interface CountryMastery extends MasteryState {
  correctCount: number;
  wrongCount: number;
}

export interface AnswerRecord extends GradedAnswer {
  userId: string;
  answeredAt: Date;
}

@Injectable()
export class ProgressRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Dominio del jugador por país (clave: ISO alpha-3), de capitales o de banderas. */
  async findMastery(
    userId: string,
    topic: MasteryTopic,
  ): Promise<Map<string, CountryMastery>> {
    const { rows } = await this.pool.query<{
      iso_alpha3: string;
      level: number;
      due_at: Date;
      correct_count: number;
      wrong_count: number;
    }>(
      `SELECT c.iso_alpha3, m.level, m.due_at, m.correct_count, m.wrong_count
       FROM ${MASTERY_TABLES[topic]} m
       JOIN countries c ON c.id = m.country_id
       WHERE m.user_id = $1`,
      [userId],
    );
    return new Map(
      rows.map((r) => [
        r.iso_alpha3,
        {
          level: r.level,
          dueAt: r.due_at,
          correctCount: r.correct_count,
          wrongCount: r.wrong_count,
        },
      ]),
    );
  }

  /**
   * Guarda la respuesta y actualiza el dominio que corresponde (capital o bandera) con `nextState`, en una
   * transacción. Si esa respuesta ya estaba guardada (misma lección y país), no
   * la cuenta otra vez y devuelve el dominio actual. `null` si el país no existe.
   */
  async recordAnswer(
    answer: AnswerRecord,
    nextState: (previous: MasteryState | undefined) => MasteryState,
  ): Promise<MasteryState | null> {
    const table = MASTERY_TABLES[masteryTopicOf(answer.questionType)];
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const country = await client.query<{ id: number }>(
        'SELECT id FROM countries WHERE iso_alpha3 = $1',
        [answer.isoAlpha3],
      );
      const countryId = country.rows[0]?.id;
      if (countryId === undefined) {
        await client.query('ROLLBACK');
        return null;
      }

      const inserted = await client.query(
        `INSERT INTO answers (user_id, country_id, lesson_id, question_type, correct, answered_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id, lesson_id, country_id) DO NOTHING`,
        [
          answer.userId,
          countryId,
          answer.lessonId,
          answer.questionType,
          answer.correct,
          answer.answeredAt,
        ],
      );
      const current = await client.query<{ level: number; due_at: Date }>(
        `SELECT level, due_at FROM ${table}
         WHERE user_id = $1 AND country_id = $2
         FOR UPDATE`,
        [answer.userId, countryId],
      );
      const previous = current.rows[0]
        ? { level: current.rows[0].level, dueAt: current.rows[0].due_at }
        : undefined;

      if (inserted.rowCount === 0 && previous) {
        await client.query('COMMIT');
        return previous;
      }

      const next = nextState(previous);
      await client.query(
        `INSERT INTO ${table} AS m
           (user_id, country_id, level, due_at, correct_count, wrong_count, last_answered_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, country_id) DO UPDATE SET
           level = EXCLUDED.level,
           due_at = EXCLUDED.due_at,
           correct_count = m.correct_count + EXCLUDED.correct_count,
           wrong_count = m.wrong_count + EXCLUDED.wrong_count,
           last_answered_at = EXCLUDED.last_answered_at`,
        [
          answer.userId,
          countryId,
          next.level,
          next.dueAt,
          answer.correct ? 1 : 0,
          answer.correct ? 0 : 1,
          answer.answeredAt,
        ],
      );
      await client.query('COMMIT');
      return next;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
