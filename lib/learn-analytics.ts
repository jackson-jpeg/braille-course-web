/**
 * Shared constants for anonymous free-course & game engagement tracking.
 *
 * This is server-safe (no browser APIs) so both the ingestion route and the
 * admin aggregation route can import it. The matching client-side sender lives
 * in `lib/analytics-track.ts`.
 */

import type { GameId } from './progress-types';
import { GAME_NAMES } from './game-recommendations';
import { LESSON_SLUGS } from './course-curriculum';
import { findStop } from './games/path';

/** The only event types the ingestion endpoint accepts. */
export const ANALYTICS_EVENT_TYPES = [
  'lesson_start',
  'lesson_complete',
  'game_play',
  // Meet the Six on /practice: the target is a stop id from lib/games/path.ts (w1-s1 ...).
  'practice_start',
  'practice_complete',
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

/**
 * Events that are only counted: sent and stored with no visitor id (the lead, 2026-12-20: no lasting id, only event
 * names and counts). Their rows hold COUNT_ONLY_VISITOR_ID in place of an id.
 */
export const COUNT_EVENT_TYPES = ['practice_start', 'practice_complete'] as const;
export type CountEventType = (typeof COUNT_EVENT_TYPES)[number];
export const COUNT_ONLY_VISITOR_ID = '';
export function isCountEvent(eventType: string): eventType is CountEventType {
  return (COUNT_EVENT_TYPES as readonly string[]).includes(eventType);
}

/** Human labels for each game. */
export const GAME_LABELS: Record<GameId, string> = GAME_NAMES;

/**
 * Lesson events must name a real lesson, game events a real game and practice events a real stop, so junk never
 * reaches the table.
 */
export function isKnownTarget(eventType: AnalyticsEventType, target: string): boolean {
  if (eventType === 'game_play') return Object.prototype.hasOwnProperty.call(GAME_NAMES, target);
  if (eventType === 'practice_start' || eventType === 'practice_complete') return findStop(target) !== undefined;
  return LESSON_SLUGS.includes(target);
}

/** Caps to keep the public endpoint from storing junk. */
export const MAX_TARGET_LENGTH = 80;
export const MAX_META_LENGTH = 300;
