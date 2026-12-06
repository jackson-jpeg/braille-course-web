/**
 * @jest-environment node
 *
 * Admin login: 5 wrong passwords from one IP in 15 minutes, then 429 with Retry-After; each wrong try waits a
 * second; the right password clears the count. Runs against the route with a test password, never the live site.
 */
import { NextRequest } from 'next/server';

process.env.ADMIN_PASSWORD = 'right-password';

jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });

const login = async (password: string, ip = '203.0.113.7') => {
  const { POST } = await import('@/app/api/admin/login/route');
  const p = POST(
    new NextRequest('http://x/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
      headers: { 'x-forwarded-for': ip },
    }),
  );
  await jest.advanceTimersByTimeAsync(1000);
  return p;
};

test('a wrong password waits before it answers', async () => {
  const { POST } = await import('@/app/api/admin/login/route');
  const { WRONG_PASSWORD_DELAY_MS } = await import('@/lib/rate-limit');
  expect(WRONG_PASSWORD_DELAY_MS).toBeGreaterThanOrEqual(1000);
  let done = false;
  const p = POST(
    new NextRequest('http://x/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: 'nope' }),
      headers: { 'x-forwarded-for': '198.51.100.1' },
    }),
  ).then((r) => ((done = true), r));
  await jest.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS - 50);
  expect(done).toBe(false);
  await jest.advanceTimersByTimeAsync(100);
  expect((await p).status).toBe(401);
});

test('five wrong tries, then the sixth is refused with 429 even with the right password; other IPs are unaffected', async () => {
  for (let i = 0; i < 4; i++) expect((await login('wrong')).status).toBe(401);
  // The 5th try is counted too; the 6th is over the limit.
  expect((await login('wrong')).status).toBe(401);
  const blocked = await login('right-password');
  expect(blocked.status).toBe(429);
  expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
  expect((await login('right-password', '192.0.2.50')).status).toBe(200);
});
