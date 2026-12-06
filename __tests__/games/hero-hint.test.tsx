/**
 * UX pass item 7 (2026-12-05): the hover hint is for a mouse, so touch screens never see it (no "tap each letter"
 * prompt either), and the decorative headers are smaller.
 */
import fs from 'fs';
import path from 'path';
import { act, render } from '@testing-library/react';
import BrailleHero from '@/components/BrailleHero';

const realMatchMedia = window.matchMedia;
afterEach(() => {
  jest.useRealTimers();
  window.matchMedia = realMatchMedia;
});

/** A screen with no hover (a phone or tablet), as `(hover: none)` reports it. */
function noHover() {
  window.matchMedia = ((query: string) => ({
    matches: query === '(hover: none)',
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

function renderHero() {
  jest.useFakeTimers();
  const r = render(<BrailleHero word="LEARN BRAILLE" />);
  act(() => {
    jest.advanceTimersByTime(3000);
  });
  return r;
}

test('with a mouse, the hint says to hover', () => {
  const { container } = renderHero();
  expect(container.querySelector('.braille-hint')?.textContent).toBe('hover over each letter');
});

test('on a touch screen there is no hint at all', () => {
  noHover();
  const { container } = renderHero();
  expect(container.querySelector('.braille-hint')).toBeNull();
  expect(container.textContent).not.toMatch(/tap each letter|hover over/);
});

test('CSS: smaller header cells, and the hint hidden on touch before hydration', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');
  const block = css.slice(css.indexOf('Decorative braille headers, smaller'));
  expect(block).toMatch(/\.braille-cell \{\s*width: 22px;\s*height: 34px;/);
  expect(block).toMatch(
    /@media \(hover: none\) \{\s*\.braille-decoration:not\(\.celebration\) ~ \.braille-hint \{\s*display: none;/,
  );
});
