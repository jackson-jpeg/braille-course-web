import { render, screen } from '@testing-library/react';
import SubstituteLessonPage from '@/app/world-braille-day/class-pack/substitute/page';
import { ANSWERS, EXPERT, NEVER, SOURCES, SUB_STEPS } from '@/lib/substitute-lesson';

describe('the substitute lesson', () => {
  test('thirty minutes, minute by minute, no gaps, each step with something to say', () => {
    const spans = SUB_STEPS.map((s) =>
      s.minutes
        .match(/^(\d+) to (\d+) minutes$/)!
        .slice(1)
        .map(Number),
    );
    expect(spans[0][0]).toBe(0);
    expect(spans[spans.length - 1][1]).toBe(30);
    for (let i = 1; i < spans.length; i++) expect(spans[i][0]).toBe(spans[i - 1][1]);
    for (const s of SUB_STEPS) expect(s.say.length).toBeGreaterThan(0);
  });

  test('the questions the brief names are answered, every answer has a source', () => {
    const qs = ANSWERS.map((a) => a.question);
    expect(qs).toContain('“Can blind people see anything?”');
    expect(qs).toContain('“How do blind kids play tag?”');
    for (const a of ANSWERS) {
      expect(a.sources.length).toBeGreaterThan(0);
      for (const id of a.sources) expect(SOURCES[id].url).toMatch(/^https:\/\//);
    }
  });

  test('no blindfold games, with the reason and its source', () => {
    const blindfold = NEVER.find((n) => /blindfold/i.test(n.rule))!;
    expect(blindfold.why).toMatch(/study/);
    expect(blindfold.sources).toEqual(expect.arrayContaining(['silverman', 'johnson']));
  });

  test('the expert offer is arranged ahead by the child’s own teachers, never by the substitute on the spot', () => {
    const text = EXPERT.lines.join(' ');
    expect(text).toMatch(/Their own teacher arranges this ahead, not you/);
    expect(text).toMatch(/If nothing was arranged, do not ask/);
    expect(text).toMatch(/Never guess who reads braille/);
  });

  test('the page: one h1, the five sections, every cited source listed with its link, Delaney credited', () => {
    const { container } = render(<SubstituteLessonPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      EXPERT.heading,
      'The lesson',
      'Questions children ask',
      'Never',
      'Sources, read December 25, 2026',
    ]);
    const cited = new Set([
      ...ANSWERS.flatMap((a) => a.sources),
      ...NEVER.flatMap((n) => n.sources),
      'musee',
      'afb-braille',
    ]);
    for (const id of cited) {
      const li = container.querySelector(`#src-${id}`);
      expect(li?.querySelector('a')?.getAttribute('href')).toBe(SOURCES[id as keyof typeof SOURCES].url);
    }
    expect(screen.getByText('From Delaney Costello, Teacher of the Visually Impaired')).toBeTruthy();
    expect(container.textContent).not.toMatch(/unpossible|studio|—/i);
  });
});
