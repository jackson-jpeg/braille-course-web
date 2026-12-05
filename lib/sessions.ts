/**
 * Private 1-on-1 sessions with Delaney (the /appointments page). UX pass item 10 (2026-12-05) asked the page to
 * state the session length and price. Neither is published anywhere yet, so they are placeholders until Delaney
 * says (asked through the lead's Inbox). Never invent them. While either is a placeholder the page leaves the
 * line out instead of showing brackets to visitors.
 */
export const PRIVATE_SESSION = {
  /** e.g. '60 minutes' */
  length: '[LENGTH]',
  /** e.g. '$75' */
  price: '[PRICE]',
};

const isPlaceholder = (v: string) => /^\[.*\]$/.test(v.trim());

/** "Sessions are 60 minutes, $75 each." or null while a value is still a placeholder. */
export function sessionTermsLine(s: { length: string; price: string } = PRIVATE_SESSION): string | null {
  if (isPlaceholder(s.length) || isPlaceholder(s.price)) return null;
  return `Sessions are ${s.length}, ${s.price} each.`;
}
