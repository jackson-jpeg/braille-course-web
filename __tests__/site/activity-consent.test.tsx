/**
 * Anonymous activity is opt-in, asked in the page (the welcome popup on /games was removed, UX pass item 4,
 * 2026-12-04). Only "Yes, count it" is a yes; "No thanks" and not answering leave it off. Once answered, it is not
 * asked again, and a visitor who answered the old popup is not asked either.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import ActivityConsentNote from '@/components/ActivityConsentNote';
import { track } from '@/lib/analytics-track';
import {
  clearProgress,
  hasActivityConsent,
  loadProgress,
  markOnboardingSeen,
  setTrackingConsent,
  VISITOR_ID_KEY,
} from '@/lib/progress-storage';

const beacon = jest.fn((_url: string, _body: Blob) => true);

beforeEach(() => {
  clearProgress();
  localStorage.clear();
  beacon.mockClear();
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
});

const note = () => screen.queryByRole('complementary', { name: 'Anonymous activity' });

test('not answering sends nothing', async () => {
  await act(async () => {
    render(<ActivityConsentNote />);
  });
  expect(note()).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull(); // in the page, not a popup
  expect(hasActivityConsent()).toBe(false);
  track('game_play', 'wordgame');
  expect(beacon).not.toHaveBeenCalled();
});

test('"No thanks" is a no: nothing sent, no visitor id, not asked again', async () => {
  await act(async () => {
    render(<ActivityConsentNote />);
  });
  fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));
  expect(note()).toBeNull();
  expect(loadProgress().settings.hasSeenOnboarding).toBe(true);
  expect(hasActivityConsent()).toBe(false);
  track('game_play', 'wordgame');
  expect(beacon).not.toHaveBeenCalled();
  expect(localStorage.getItem(VISITOR_ID_KEY)).toBeNull();
});

test('"Yes, count it" is the only yes', async () => {
  await act(async () => {
    render(<ActivityConsentNote />);
  });
  fireEvent.click(screen.getByRole('button', { name: 'Yes, count it' }));
  expect(note()).toBeNull();
  expect(hasActivityConsent()).toBe(true);
  track('game_play', 'wordgame');
  expect(beacon).toHaveBeenCalled();
});

test('someone who already answered (here or in the old popup) is not asked', async () => {
  markOnboardingSeen();
  setTrackingConsent(false);
  await act(async () => {
    render(<ActivityConsentNote />);
  });
  expect(note()).toBeNull();
});
