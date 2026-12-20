/**
 * @jest-environment node
 *
 * The admin Learners rollup counts Meet the Six practice (/practice) per stop, in path order, beside lessons and
 * games, and /api/track accepts practice events only for real stops.
 */
import { NextRequest } from 'next/server';

jest.mock('@/lib/admin-auth', () => ({ isAuthorized: () => true }));
jest.mock('@/lib/prisma', () => ({
  prisma: { analyticsEvent: { findMany: jest.fn(), create: jest.fn() } },
}));

import { prisma } from '@/lib/prisma';
import { GET } from '@/app/api/admin/learn-analytics/route';
import { POST } from '@/app/api/track/route';

const findMany = prisma.analyticsEvent.findMany as jest.Mock;
const create = prisma.analyticsEvent.create as jest.Mock;
const now = new Date();
const ev = (visitorId: string, eventType: string, target: string) => ({ visitorId, eventType, target, createdAt: now });

test('practice events roll up per stop, in path order', async () => {
  findMany.mockResolvedValue([
    ev('v1', 'practice_start', 'w1-s3'),
    ev('v1', 'practice_start', 'w1-s1'),
    ev('v1', 'practice_complete', 'w1-s1'),
    ev('v2', 'practice_start', 'w1-s1'),
    ev('v2', 'lesson_start', 'letters-a-j'),
  ]);
  const res = await GET(new NextRequest('http://x/api/admin/learn-analytics?days=30'));
  const body = await res.json();
  expect(body.totals).toMatchObject({ practiceStarts: 3, practiceCompletes: 1, lessonStarts: 1 });
  expect(body.perPracticeStop).toEqual([
    { id: 'w1-s1', world: 'World 1 (a to j)', title: expect.any(String), starts: 2, completes: 1, learners: 2 },
    { id: 'w1-s3', world: 'World 1 (a to j)', title: expect.any(String), starts: 1, completes: 0, learners: 1 },
  ]);
});

const post = (body: object) =>
  POST(
    new NextRequest('http://x/api/track', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.7' },
    }),
  );

test('/api/track stores a practice event for a real stop and refuses a made-up one', async () => {
  create.mockResolvedValue({});
  expect((await post({ visitorId: 'v1', eventType: 'practice_complete', target: 'w3-s5' })).status).toBe(204);
  expect(create).toHaveBeenCalledTimes(1);
  expect((await post({ visitorId: 'v1', eventType: 'practice_start', target: 'w9-s1' })).status).toBe(400);
  expect(create).toHaveBeenCalledTimes(1);
});
