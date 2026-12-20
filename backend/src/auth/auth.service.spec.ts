import { UnauthorizedException } from '@nestjs/common';
import type { Profile } from 'passport-google-oauth20';
import type { AuthRepository } from './auth.repository.js';
import { AuthService, hashToken } from './auth.service.js';

function setup() {
  const repository = {
    upsertGoogleUser: vi.fn((account) =>
      Promise.resolve({ id: 'u1', ...account }),
    ),
    createSession: vi.fn().mockResolvedValue(undefined),
    findUserBySession: vi.fn().mockResolvedValue(null),
  };
  return {
    repository,
    service: new AuthService(repository as unknown as AuthRepository),
  };
}

const profile = (overrides: Partial<Profile> = {}) =>
  ({
    id: 'google-123',
    displayName: 'Claudia',
    emails: [{ value: 'Claudia@Example.com', verified: true }],
    photos: [{ value: 'https://example.com/foto.png' }],
    ...overrides,
  }) as Profile;

describe('AuthService', () => {
  it('crea o actualiza el jugador con el email verificado en minúsculas', async () => {
    const { service, repository } = setup();
    await service.loginWithGoogle(profile());
    expect(repository.upsertGoogleUser).toHaveBeenCalledWith({
      googleId: 'google-123',
      email: 'claudia@example.com',
      displayName: 'Claudia',
      avatarUrl: 'https://example.com/foto.png',
    });
  });

  it('rechaza cuentas sin email verificado', async () => {
    const { service } = setup();
    await expect(
      service.loginWithGoogle(
        profile({ emails: [{ value: 'x@example.com', verified: false }] }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('guarda solo el hash del token de sesión, con 30 días de vigencia', async () => {
    const { service, repository } = setup();
    const now = new Date('2026-12-20T00:00:00Z');

    const { token, expiresAt } = await service.startSession('u1', now);

    expect(token).toMatch(/^[\w-]{43}$/);
    expect(expiresAt.toISOString()).toBe('2027-01-19T00:00:00.000Z');
    const [, storedHash] = repository.createSession.mock.calls[0] as [
      string,
      Buffer,
    ];
    expect(storedHash.equals(hashToken(token))).toBe(true);
    expect(storedHash.toString('base64url')).not.toBe(token);
  });
});
