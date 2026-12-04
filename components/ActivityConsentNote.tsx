'use client';

import { useEffect, useState } from 'react';
import { loadProgress, markOnboardingSeen, setTrackingConsent } from '@/lib/progress-storage';

/**
 * The anonymous-activity question, asked in the page instead of a welcome popup (UX pass item 4, 2026-12-04).
 * Opt-in as before: only "Yes, count it" turns counting on; "No thanks" turns it off and forgets the visitor id;
 * not answering leaves it off. Shown until answered, here and on every game page.
 */
export default function ActivityConsentNote() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    try {
      const { settings } = loadProgress();
      // Not answered yet: the old welcome box and this note both mark onboarding seen when answered.
      setAsk(!settings.hasSeenOnboarding);
    } catch {
      setAsk(false); // no storage (private browsing): nothing can be counted, so do not ask
    }
  }, []);

  if (!ask) return null;

  const answer = (yes: boolean) => {
    markOnboardingSeen();
    setTrackingConsent(yes);
    setAsk(false);
  };

  return (
    <aside className="activity-consent" aria-label="Anonymous activity">
      <p className="activity-consent-text">
        Your progress stays on your device. May we also count anonymous lesson and game activity (never your name or
        email) to see what helps learners?
      </p>
      <div className="activity-consent-actions">
        <button type="button" className="activity-consent-yes" onClick={() => answer(true)}>
          Yes, count it
        </button>
        <button type="button" className="activity-consent-no" onClick={() => answer(false)}>
          No thanks
        </button>
      </div>
    </aside>
  );
}
