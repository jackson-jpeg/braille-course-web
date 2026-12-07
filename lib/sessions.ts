/**
 * Private 1-on-1 sessions with Delaney (the /appointments page). UX pass item 10 (2026-12-05) asked the page to
 * state the session length and price. Set 2026-12-07 from Jackson's answer to Inbox de443c75 (60 minutes, $75,
 * and say financial assistance can be discussed). Never invent them. If either goes back to a placeholder the page
 * leaves the line out instead of showing brackets to visitors.
 */
export const PRIVATE_SESSION = {
  /** e.g. '60 minutes' */
  length: '60 minutes',
  /** e.g. '$75' */
  price: '$75',
};

/** Shown under the terms line (Jackson, de443c75: financial assistance can be discussed). */
export const FINANCIAL_ASSISTANCE_LINE =
  "Cost shouldn't keep anyone from learning braille. If $75 is a stretch, ask about financial assistance.";

const isPlaceholder = (v: string) => /^\[.*\]$/.test(v.trim());

/** "Sessions are 60 minutes, $75 each." or null while a value is still a placeholder. */
export function sessionTermsLine(s: { length: string; price: string } = PRIVATE_SESSION): string | null {
  if (isPlaceholder(s.length) || isPlaceholder(s.price)) return null;
  return `Sessions are ${s.length}, ${s.price} each.`;
}
