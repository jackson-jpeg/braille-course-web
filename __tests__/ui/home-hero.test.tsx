/** UX pass 2026-11-30, item 3: two actions right under Delaney's name and title, and no photo yet. */
import { render, screen } from '@testing-library/react';
import HubPage from '@/app/page';

test('the hero offers "Request a session" and "Start the free course" right after the heading', () => {
  const { container } = render(<HubPage />);
  const hero = container.querySelector('.hub-hero')!;
  const book = screen.getByRole('link', { name: 'Request a session' });
  const course = screen.getByRole('link', { name: 'Start the free course' });
  expect(book.getAttribute('href')).toBe('/appointments');
  // 2026-12-21: straight into lesson 1, not the lesson list (__tests__/course/home-start.test.tsx).
  expect(course.getAttribute('href')).toBe('/learn/the-braille-cell');
  expect(hero.contains(book) && hero.contains(course)).toBe(true);
  // Order inside the hero: h1 (name, title), tagline, then the two buttons.
  const order = [...hero.querySelectorAll('h1, .hub-hero-subtitle, .hub-hero-actions')].map(
    (e) => e.className || e.tagName,
  );
  expect(order).toEqual(['H1', 'hub-hero-subtitle', 'hub-hero-actions']);
  expect(hero.querySelector('img')).toBeNull(); // the photo waits for Delaney
});
