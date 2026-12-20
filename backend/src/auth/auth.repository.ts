import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants.js';
import type { SessionUser } from './auth.types.js';

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
}

export interface GoogleAccount {
  googleId: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

const USER_COLUMNS = 'u.id, u.email, u.display_name, u.avatar_url';

@Injectable()
export class AuthRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /**
   * Devuelve el jugador de esa cuenta de Google y actualiza su nombre y foto.
   * Si no existe, lo crea; si ya hay un jugador con ese email, le une la cuenta.
   */
  async upsertGoogleUser(account: GoogleAccount): Promise<SessionUser> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const linked = await client.query<UserRow>(
        `UPDATE users u
         SET display_name = $2, avatar_url = $3
         FROM auth_identities i
         WHERE i.user_id = u.id AND i.provider = 'google' AND i.provider_user_id = $1
         RETURNING ${USER_COLUMNS}`,
        [account.googleId, account.displayName, account.avatarUrl],
      );
      let user = linked.rows[0];
      if (!user) {
        const upserted = await client.query<UserRow>(
          `INSERT INTO users AS u (email, display_name, avatar_url)
           VALUES ($1, $2, $3)
           ON CONFLICT (email) DO UPDATE
             SET display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url
           RETURNING ${USER_COLUMNS}`,
          [account.email, account.displayName, account.avatarUrl],
        );
        user = upserted.rows[0];
        await client.query(
          `INSERT INTO auth_identities (user_id, provider, provider_user_id)
           VALUES ($1, 'google', $2)`,
          [user.id, account.googleId],
        );
      }
      await client.query('COMMIT');
      return toSessionUser(user);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /** Crea una sesión y, de paso, borra las vencidas del jugador. */
  async createSession(
    userId: string,
    tokenHash: Buffer,
    expiresAt: Date,
  ): Promise<void> {
    await this.pool.query(
      `WITH expired AS (
         DELETE FROM user_sessions WHERE user_id = $1 AND expires_at <= now()
       )
       INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    );
  }

  async findUserBySession(tokenHash: Buffer): Promise<SessionUser | null> {
    const { rows } = await this.pool.query<UserRow>(
      `SELECT ${USER_COLUMNS}
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [tokenHash],
    );
    return rows[0] ? toSessionUser(rows[0]) : null;
  }

  async deleteSession(tokenHash: Buffer): Promise<void> {
    await this.pool.query('DELETE FROM user_sessions WHERE token_hash = $1', [
      tokenHash,
    ]);
  }
}

function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
  };
}
