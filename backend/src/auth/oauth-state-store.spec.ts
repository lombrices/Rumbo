import type { Request } from 'express';
import { OAUTH_STATE_COOKIE } from './auth.config.js';
import { CookieStateStore } from './oauth-state-store.js';

function fakeRequest(cookies: Record<string, string> = {}) {
  const res = { cookie: vi.fn(), clearCookie: vi.fn() };
  return { req: { cookies, res } as unknown as Request, res };
}

describe('CookieStateStore', () => {
  const store = new CookieStateStore({ httpOnly: true, path: '/' });

  it('tiene la aridad que espera passport-oauth2', () => {
    expect(store.store.length).toBe(2);
    expect(store.verify.length).toBe(3);
  });

  it('guarda el state en una cookie y lo acepta a la vuelta', () => {
    const { req, res } = fakeRequest();
    let state = '';
    store.store(req, (_err, s) => (state = s!));

    expect(state).toMatch(/^[\w-]{32}$/);
    expect(res.cookie).toHaveBeenCalledWith(
      OAUTH_STATE_COOKIE,
      state,
      expect.objectContaining({ httpOnly: true }),
    );

    const back = fakeRequest({ [OAUTH_STATE_COOKIE]: state });
    const callback = vi.fn();
    store.verify(back.req, state, callback);
    expect(callback).toHaveBeenCalledWith(null, true);
    expect(back.res.clearCookie).toHaveBeenCalled();
  });

  it('rechaza un state distinto o sin cookie', () => {
    const callback = vi.fn();
    store.verify(
      fakeRequest({ [OAUTH_STATE_COOKIE]: 'uno' }).req,
      'otro',
      callback,
    );
    store.verify(fakeRequest().req, 'otro', callback);
    expect(callback.mock.calls.every(([, ok]) => ok === false)).toBe(true);
  });
});
