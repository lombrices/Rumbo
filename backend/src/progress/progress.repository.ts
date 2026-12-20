import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants.js';
import type { MasteryState } from './mastery-rules.js';
import type { GradedAnswer } from './progress.types.js';

export interface AnswerRecord extends GradedAnswer {
  userId: string;
  answeredAt: Date;
}

@Injectable()
export class ProgressRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Dominio del jugador por país (clave: ISO alpha-3). */
  async findMastery(userId: string): Promise<Map<string, MasteryState>> {
    const { rows } = await this.pool.query<{
      iso_alpha3: string;
      level: number;
      due_at: Date;
    }>(
      `SELECT c.iso_alpha3, m.level, m.due_at
       FROM country_mastery m
       JOIN countries c ON c.id = m.country_id
       WHERE m.user_id = $1`,
      [userId],
    );
    return new Map(
      rows.map((r) => [r.iso_alpha3, { level: r.level, dueAt: r.due_at }]),
    );
  }

  async findCompletedLessons(userId: string): Promise<Set<string>> {
    const { rows } = await this.pool.query<{ lesson_key: string }>(
      'SELECT lesson_key FROM lesson_completions WHERE user_id = $1',
      [userId],
    );
    return new Set(rows.map((r) => r.lesson_key));
  }

  /** Guarda la primera vez que el jugador termina una lección. */
  async recordLessonCompletion(
    userId: string,
    lessonKey: string,
    completedAt: Date,
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO lesson_completions (user_id, lesson_key, completed_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, lesson_key) DO NOTHING`,
      [userId, lessonKey, completedAt],
    );
  }

  /**
   * Guarda la respuesta y actualiza el dominio del país con `nextState`, en una
   * transacción. Si esa respuesta ya estaba guardada (misma lección y país), no
   * la cuenta otra vez y devuelve el dominio actual. `null` si el país no existe.
   */
  async recordAnswer(
    answer: AnswerRecord,
    nextState: (previous: MasteryState | undefined) => MasteryState,
  ): Promise<MasteryState | null> {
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
        `SELECT level, due_at FROM country_mastery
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
        `INSERT INTO country_mastery
           (user_id, country_id, level, due_at, correct_count, wrong_count, last_answered_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, country_id) DO UPDATE SET
           level = EXCLUDED.level,
           due_at = EXCLUDED.due_at,
           correct_count = country_mastery.correct_count + EXCLUDED.correct_count,
           wrong_count = country_mastery.wrong_count + EXCLUDED.wrong_count,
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
