'use client';

/**
 * Admin deep links (2026-11-30): every tab and sub-tab has its own URL, e.g. /admin/payments/coupons or
 * /admin/emails/received, and the browser's back button steps through them. The URL is the only state: a tab reads
 * its segment from the path and changing it pushes a history entry (the hooks follow pushState and popstate;
 * Next's usePathname supplies the path for the server render).
 */
import { useCallback, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

/** The path segments after /admin. */
export function adminSegments(pathname: string | null): string[] {
  const parts = (pathname ?? '').split('/').filter(Boolean);
  return parts[0] === 'admin' ? parts.slice(1) : [];
}

/** The URL for a tab and, optionally, one of its sub-tabs. The default tab and default sub-tabs add no segment. */
export function adminHref(tab: string, sub?: string, defaults: { tab?: string; sub?: string } = {}): string {
  const showSub = sub && sub !== defaults.sub;
  if (tab === (defaults.tab ?? 'overview') && !showSub) return '/admin';
  return showSub ? `/admin/${tab}/${sub}` : `/admin/${tab}`;
}

const NAV_EVENT = 'admin-nav';

function push(href: string) {
  if (typeof window === 'undefined' || window.location.pathname === href) return;
  window.history.pushState(null, '', href);
  window.dispatchEvent(new Event(NAV_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAV_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAV_EVENT, onChange);
  };
}

/** The current path: the browser's own once running, Next's during the server render and hydration. */
function useCurrentPath(): string | null {
  const serverPath = usePathname();
  return useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => serverPath,
  );
}

/** The main tab: the first segment after /admin, or `fallback` when it is missing or unknown. */
export function useAdminTab<T extends string>(tabs: readonly T[], fallback: T): [T, (t: T) => void] {
  const seg = adminSegments(useCurrentPath())[0];
  const tab = tabs.includes(seg as T) ? (seg as T) : fallback;
  const setTab = useCallback((t: T) => push(adminHref(t, undefined, { tab: fallback })), [fallback]);
  return [tab, setTab];
}

/** A sub-tab of `tab`: the second segment after /admin, or `fallback` when it is missing or unknown. */
export function useAdminSubTab<T extends string>(tab: string, subs: readonly T[], fallback: T): [T, (s: T) => void] {
  const segs = adminSegments(useCurrentPath());
  const sub = segs[0] === tab && subs.includes(segs[1] as T) ? (segs[1] as T) : fallback;
  const setSub = useCallback((s: T) => push(adminHref(tab, s, { sub: fallback })), [tab, fallback]);
  return [sub, setSub];
}
