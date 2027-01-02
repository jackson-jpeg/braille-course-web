import fs from 'fs';
import path from 'path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import NameInBraille from '@/components/NameInBraille';
import WorldBrailleDayPage from '@/app/world-braille-day/page';
import HubPage, { revalidate as homeRevalidate } from '@/app/page';
import sitemap from '@/app/sitemap';
import { siteInventory } from '@/lib/braille/site-inventory';
import { transcribe } from '@/lib/braille/transcribe';
import { describeCells } from '@/lib/braille/prose';
import { INDICATORS, cellsKey } from '@/lib/braille/ueb';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import {
  CLASSROOM_PATHS,
  EXAMPLE_NAME,
  NAME_MAX_LENGTH,
  PATH_GAMES,
  SAMPLE_MESSAGES,
  SAMPLE_NAMES,
  brailleInventory,
  dotRows,
  isWorldBrailleDay,
  isWorldBrailleDaySeason,
  isWritable,
  nameToBraille,
  resolveStep,
} from '@/lib/world-braille-day';
import { checkAllCells, dotsKey, readCells } from '../helpers/cells';
import { GAMES } from '@/lib/games/catalog';

const ROOT = path.resolve(__dirname, '..', '..');
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];
const DIGITS = [...'0123456789'];
const WRITABLE = [
  ...LETTERS,
  ...LETTERS.map((l) => l.toUpperCase()),
  ...DIGITS,
  ' ',
  '-',
  "'",
  '’',
  '.',
  ',',
  '!',
  '?',
];

function okTokens(raw: string) {
  const r = nameToBraille(raw);
  if (r.status !== 'ok') throw new Error(`expected "${raw}" to be writable, got ${r.status}`);
  return r;
}

/*
 * Known UEB cells, typed here from the rulebook (ICEB Rules of UEB, 2024) and not from lib/braille,
 * so the box's output is checked against an independent answer. Each cell is its raised dots.
 */
const K = {
  cap: [6],
  num: [3, 4, 5, 6],
  g1: [5, 6],
  period: [2, 5, 6],
  comma: [2],
  excl: [2, 3, 5],
  quest: [2, 3, 6],
  apos: [3],
  hyphen: [3, 6],
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  w: [2, 4, 5, 6],
  y: [1, 3, 4, 5, 6],
} as const;
type Known = keyof typeof K;
const cellsOf = (raw: string) =>
  okTokens(raw)
    .tokens.filter((t) => t.kind !== 'space')
    .flatMap((t) => t.cells.map((c) => [...c].sort((x, y) => x - y)));
const known = (...signs: Known[]) => signs.map((s) => [...K[s]]);

describe('name box: numbers and punctuation against known UEB cells', () => {
  test.each([
    // digits are a to j after the numeric indicator (6.1)
    ['1234567890', known('num', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j')],
    ['2026', known('num', 'b', 'j', 'b', 'f')],
    // a space ends the number; a new number takes the indicator again (6.1.2)
    ['Jan 4, 1809', known('cap', 'j', 'a', 'n', 'num', 'd', 'comma', 'num', 'a', 'h', 'j', 'i')],
    // period and comma inside a number stay in numeric mode (6.2.1)
    ['1.5', known('num', 'a', 'period', 'e')],
    ['10,000', known('num', 'a', 'j', 'comma', 'j', 'j', 'j')],
    // a lowercase a to j right after a digit takes the grade 1 indicator (6.5.2); a capital does not
    ['3b', known('num', 'c', 'g1', 'b')],
    ['Room 12B', known('cap', 'r', 'o', 'o', 'm', 'num', 'a', 'b', 'cap', 'b')],
    // letters after k need no indicator
    ['4 kids', known('num', 'd', 'k', 'i', 'd', 's')],
    // punctuation (7.x)
    ['Hi!', known('cap', 'h', 'i', 'excl')],
    ['Why?', known('cap', 'w', 'h', 'y', 'quest')],
    ['Hi, Jo.', known('cap', 'h', 'i', 'comma', 'cap', 'j', 'o', 'period')],
    ['Born in 1809.', known('cap', 'b', 'o', 'r', 'n', 'i', 'n', 'num', 'a', 'h', 'j', 'i', 'period')],
    // a question mark opening a sequence takes the grade 1 indicator (7.5.3)
    ['?', known('g1', 'quest')],
    // capitals: one letter (8.3), a whole word (8.4)
    ['Louis', known('cap', 'l', 'o', 'u', 'i', 's')],
    ['JO', [[6], [6], ...known('j', 'o')]],
    ["It's 4.", known('cap', 'i', 't', 'apos', 's', 'num', 'd', 'period')],
    ['Grade 3-B', known('cap', 'g', 'r', 'a', 'd', 'e', 'num', 'c', 'hyphen', 'cap', 'b')],
  ] as [string, number[][]][])('"%s"', (text, expected) => {
    expect(cellsOf(text)).toEqual(expected);
  });

  test('every digit and each of . , ! ? writes inside, before and after words and numbers', () => {
    for (const ch of [...DIGITS, '.', ',', '!', '?'])
      for (const s of [`a${ch}b`, `${ch}ab`, `ab${ch}`, `Ab ${ch}`, `1${ch}2`]) expect(okTokens(s).print).toBe(s);
  });
});

describe('name box: what it writes', () => {
  test('exactly the letters, digits, space, hyphen, apostrophes and . , ! ? are writable (every BMP code point checked)', () => {
    const writable: string[] = [];
    for (let cp = 0; cp <= 0xffff; cp++) {
      const ch = String.fromCodePoint(cp);
      if (isWritable(ch)) writable.push(ch);
    }
    expect(writable.sort()).toEqual([...WRITABLE].sort());
  });

  test.each(WRITABLE.filter((c) => c !== ' '))('"%s" transcribes inside, before and after a word', (ch) => {
    for (const s of [`a${ch}b`, `${ch}ab`, `ab${ch}`, `AB${ch}CD`]) expect(okTokens(s).print).toBe(s);
  });

  test.each([...SAMPLE_NAMES, ...SAMPLE_MESSAGES])(
    'sample "%s": cells are exactly the transcriber’s uncontracted UEB',
    (name) => {
      const r = okTokens(name);
      expect(cellsKey(r.tokens.flatMap((t) => t.cells))).toBe(cellsKey(transcribe(name)));
    },
  );

  test('a capital is written with the capital letter indicator, a capitalized word with the word indicator', () => {
    expect(okTokens('Louis').tokens[0].signId).toBe(INDICATORS.capitalLetter.id);
    expect(okTokens('JO').tokens[0].signId).toBe(INDICATORS.capitalWord.id);
  });

  test('straight and curly apostrophes are the same sign', () => {
    expect(cellsKey(transcribe("O'Brien"))).toBe(cellsKey(okTokens('O’Brien').tokens.flatMap((t) => t.cells)));
  });

  test('spaces are normalized, and an empty name is empty', () => {
    expect(okTokens('  Jo \t  Ann  ').print).toBe('Jo Ann');
    expect(nameToBraille('   ').status).toBe('empty');
    expect(nameToBraille('').status).toBe('empty');
  });

  test(`over ${NAME_MAX_LENGTH} characters is refused, not cut`, () => {
    expect(nameToBraille('a'.repeat(NAME_MAX_LENGTH)).status).toBe('ok');
    expect(nameToBraille('a'.repeat(NAME_MAX_LENGTH + 1)).status).toBe('too-long');
  });

  test.each([
    ['Zoë', ['ë']],
    ['José', ['é']],
    ['Room #3', ['#']],
    ['Ann & Bo', ['&']],
    ['Jo; Ann', [';']],
    ['50%', ['%']],
    ['“Hi”', ['“', '”']],
    ['<b>Jo</b>', ['<', '>', '/']],
    ['Zoë', ['ë']], // decomposed ë is normalized first, then refused
  ])('"%s" is refused and the unwritable characters named', (name, bad) => {
    const r = nameToBraille(name);
    expect(r.status).toBe('refused');
    if (r.status !== 'refused') return;
    expect(r.unsupported).toEqual(bad);
    expect(r.marks.filter((m) => !m.writable).map((m) => m.ch)).toEqual([...r.print].filter((c) => bad.includes(c)));
  });

  test('dot rows are generated from lib/braille, one per sign, spaces left out', () => {
    const r = okTokens('Jo Ann');
    const rows = dotRows(r.tokens);
    const signs = r.tokens.filter((t) => t.kind !== 'space');
    expect(rows).toEqual(signs.map((t) => ({ name: t.name, dots: describeCells(t.cells) })));
    expect(rows[0].name).toBe('capital letter indicator');
  });

  test('the page’s braille is registered with the site inventory (checked against liblouis)', () => {
    const mine = siteInventory().filter((i) => i.where === 'page:world-braille-day');
    expect(mine).toEqual(brailleInventory());
    expect(mine.map((i) => i.print)).toEqual([...SAMPLE_NAMES, ...SAMPLE_MESSAGES]);
    // the messages checked against liblouis use every digit and every sign the box adds
    const used = new Set(SAMPLE_MESSAGES.flatMap((m) => okTokens(m).tokens.map((t) => t.signId)));
    for (const id of ['numeric', 'grade1Symbol', 'period', 'comma', 'exclamation', 'question']) {
      expect([...used].some((u) => u === id || u.endsWith(id))).toBe(true);
    }
    expect(new Set(SAMPLE_MESSAGES.join('').replace(/\D/g, ''))).toEqual(new Set(DIGITS));
  });
});

describe('name box: the component', () => {
  function typeName(value: string) {
    fireEvent.change(screen.getByLabelText('Your name, or a short message'), { target: { value } });
  }

  test('shows the example name in braille and on the card, drawn correctly', () => {
    const { container } = render(<NameInBraille />);
    const drawn = readCells(container).map((c) => c.dots);
    const expected = transcribe(EXAMPLE_NAME).map(dotsKey);
    expect(drawn).toEqual([...expected, ...expected]); // the name box, then the card
    expect(checkAllCells(container)).toEqual([]);
  });

  test('the card copy of the braille is hidden from screen readers; its heading and buttons are not', () => {
    const { container } = render(<NameInBraille />);
    const card = container.querySelector('.wbd-card');
    expect(card?.getAttribute('aria-hidden')).toBe('true');
    // One braille picture and one dot list reach a screen reader: the name box's.
    expect(screen.getAllByRole('img', { name: /in braille/ })).toHaveLength(1);
    expect(screen.getAllByRole('list')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'A printable name card' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Print the name card' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /card as a picture/ })).toBeTruthy();
    expect(card?.querySelector('[tabindex], a, button, input')).toBeNull();
  });

  test('typing a name redraws it; an unwritable name shows no braille and marks the problem', () => {
    const { container } = render(<NameInBraille />);
    typeName('Mary-Jane');
    expect(readCells(container).map((c) => c.dots)).toEqual(
      [...transcribe('Mary-Jane'), ...transcribe('Mary-Jane')].map(dotsKey),
    );
    expect(screen.getByRole('button', { name: 'Print the name card' })).toBeTruthy();

    typeName('Zoë');
    expect(readCells(container)).toEqual([]);
    expect(container.querySelector('.wbd-name-unwritable')?.textContent).toContain('ë');
    expect(screen.getByText(/cannot write “ë” yet/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Print the name card' })).toBeNull();
  });

  test('the dots are sized for the longest word (words never wrap), on screen and on the card', () => {
    const { container } = render(<NameInBraille />);
    typeName('Jo Mary-Jane'); // longest word: capital, m a r y, hyphen, capital, j a n e = 11 cells
    const fits = [...container.querySelectorAll<HTMLElement>('.wbd-fit')];
    expect(fits).toHaveLength(2);
    for (const el of fits) expect(el.style.getPropertyValue('--wbd-cells')).toBe('11');
  });

  test('a word followed by a space is sized with its space cell, which sits on the same line', () => {
    const { container } = render(<NameInBraille />);
    typeName('Braille Day'); // capital, b r a i l l e, then the space cell = 9; "Day" = 4
    for (const el of container.querySelectorAll<HTMLElement>('.wbd-fit'))
      expect(el.style.getPropertyValue('--wbd-cells')).toBe('9');
    typeName('Hi, 12B!'); // capital, h, i, comma, space = 5; numeric, 1, 2, capital, b, ! = 6
    for (const el of container.querySelectorAll<HTMLElement>('.wbd-fit'))
      expect(el.style.getPropertyValue('--wbd-cells')).toBe('6');
  });

  test('a row wider than its box says so and can be scrolled from the keyboard; a row that fits stays plain', () => {
    const proto = HTMLElement.prototype;
    const original = {
      scrollWidth: Object.getOwnPropertyDescriptor(proto, 'scrollWidth'),
      clientWidth: Object.getOwnPropertyDescriptor(proto, 'clientWidth'),
    };
    let rowWidth = 300;
    Object.defineProperty(proto, 'scrollWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains('wbd-braille-scroll') ? rowWidth : 0;
      },
    });
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => 340 });
    try {
      const fits = render(<NameInBraille />);
      for (const el of fits.container.querySelectorAll('.wbd-braille-scroll')) {
        expect(el.getAttribute('tabindex')).toBeNull();
        expect(el.getAttribute('role')).toBeNull();
      }
      expect(fits.container.querySelector('.wbd-scroll-hint')).toBeNull();
      fits.unmount();

      rowWidth = 560;
      const wide = render(<NameInBraille />);
      typeName('MacKenzie-Rose');
      const boxes = [...wide.container.querySelectorAll('.wbd-braille-scroll')];
      expect(boxes).toHaveLength(2);
      const [nameBox, cardBox] = boxes;
      expect(nameBox.getAttribute('tabindex')).toBe('0');
      expect(nameBox.getAttribute('role')).toBe('region');
      expect(nameBox.getAttribute('aria-label')).toBe('The name in braille');
      const hint = document.getElementById(nameBox.getAttribute('aria-describedby') ?? '');
      expect(hint?.textContent).toBe('Scroll sideways to see the whole name.');
      // The card's copy is hidden from screen readers, so it never takes focus (no focusable inside aria-hidden).
      expect(cardBox.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(cardBox.getAttribute('tabindex')).toBeNull();
      expect(cardBox.getAttribute('role')).toBeNull();
      wide.unmount();
    } finally {
      for (const [key, desc] of Object.entries(original)) {
        if (desc) Object.defineProperty(proto, key, desc);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  test('nothing typed is sent, stored or put in the address', () => {
    const fetchSpy = jest.fn();
    const beaconSpy = jest.fn();
    const originalFetch = global.fetch;
    global.fetch = fetchSpy as unknown as typeof fetch;
    Object.defineProperty(navigator, 'sendBeacon', { value: beaconSpy, configurable: true });
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
    const href = window.location.href;
    try {
      render(<NameInBraille />);
      for (const v of ['A', 'Al', 'Alex', 'Alex Smith', 'Zoë']) act(() => typeName(v));
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(beaconSpy).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();
      expect(window.location.href).toBe(href);
    } finally {
      global.fetch = originalFetch;
      setItem.mockRestore();
    }
  });

  test('the component source has no network, storage or tracking calls', () => {
    for (const f of ['NameInBraille.tsx', 'wbd-card-image.ts']) {
      const src = fs.readFileSync(path.join(ROOT, 'components', f), 'utf8');
      expect(src).not.toMatch(
        /fetch\(|sendBeacon|localStorage|sessionStorage|track\(|umami|history\.|router|XMLHttpRequest|WebSocket|\?name=/i,
      );
    }
  });
});

describe('classroom paths', () => {
  // Each game has its own page since 2026-12-04 (UX pass item 4): steps link to /games/<id> from the catalog.
  test('every step links to a real lesson, a real game page, or the name box', () => {
    for (const p of CLASSROOM_PATHS)
      for (const s of p.steps) {
        const step = resolveStep(s);
        if (s.kind === 'lesson') expect(ALL_LESSONS.some((l) => `/learn/${l.slug}` === step.href)).toBe(true);
        if (s.kind === 'game') {
          expect(GAMES.some((g) => g.id === s.id)).toBe(true);
          expect(step.href).toBe(`/games/${s.id}`);
        }
        if (s.kind === 'name') expect(step.href).toBe('#write-your-name');
      }
  });

  test('the games named are the games on /games', () => {
    for (const [id, name] of Object.entries(PATH_GAMES)) expect(GAMES.find((g) => g.id === id)?.name).toBe(name);
    expect(Object.keys(PATH_GAMES).length).toBeGreaterThan(0);
  });

  test('ten minutes is the Braille Cell lesson and one game; thirty is letters a to j and two games', () => {
    const [ten, thirty] = CLASSROOM_PATHS;
    expect(ten.steps).toEqual([
      { kind: 'lesson', slug: 'the-braille-cell' },
      { kind: 'game', id: expect.any(String) },
    ]);
    expect(thirty.steps.filter((s) => s.kind === 'lesson')).toEqual([{ kind: 'lesson', slug: 'letters-a-j' }]);
    expect(thirty.steps.filter((s) => s.kind === 'game')).toHaveLength(2);
  });

  test('one week is the first four lessons of the course, in order', () => {
    const week = CLASSROOM_PATHS.find((p) => p.id === 'one-week')!;
    const lessons = week.steps.filter((s) => s.kind === 'lesson').map((s) => (s.kind === 'lesson' ? s.slug : ''));
    expect(lessons).toEqual(ALL_LESSONS.slice(0, 4).map((l) => l.slug));
  });
});

describe('the page', () => {
  test('renders every section, with the braille drawn correctly and no em dashes', () => {
    const { container } = render(<WorldBrailleDayPage />);
    for (const id of [
      'what-the-day-is',
      'write-your-name',
      'name-card',
      'classroom-paths',
      'for-teachers',
      'take-it-with-you',
    ])
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(checkAllCells(container)).toEqual([]);
    expect(container.textContent).not.toContain('—');
  });

  test('the name box comes first, then lesson 1, then the day and the classroom paths (lead, 2026-12-23)', () => {
    const { container } = render(<WorldBrailleDayPage />);
    const order = [...container.querySelectorAll('section[id]')].map((el) => el.id);
    expect(order.slice(0, 5)).toEqual(['top', 'write-your-name', 'name-card', 'learn-to-read-it', 'what-the-day-is']);
    expect(container.querySelector('#learn-to-read-it a')?.getAttribute('href')).toBe('/learn/the-braille-cell');
  });

  test('the page and the card are credited to Delaney, with no studio branding', () => {
    const { container } = render(<WorldBrailleDayPage />);
    expect(container.querySelector('#top .wbd-byline')?.textContent).toBe(
      'From Delaney Costello, Teacher of the Visually Impaired',
    );
    expect(container.querySelector('.wbd-card-note')?.textContent).toContain(
      'From Delaney Costello at teachbraille.org.',
    );
    expect(container.textContent).not.toMatch(/unpossible/i);
  });

  test('the braille banner is one picture with no stops, so the name box is the first control', () => {
    const { container } = render(<WorldBrailleDayPage />);
    const banner = container.querySelector('#top .braille-interactive-area');
    expect(banner?.getAttribute('role')).toBe('img');
    expect(banner?.getAttribute('aria-label')).toBe('world braille day in braille');
    expect(banner?.querySelectorAll('[role="button"], [tabindex]')).toHaveLength(0);
    const firstControl = container.querySelector(
      '.wbd-page input, .wbd-page button, .wbd-page a, .wbd-page [tabindex]',
    );
    expect(firstControl?.getAttribute('id')).toBe(
      container.querySelector('#write-your-name input')?.getAttribute('id'),
    );
    // Every other page's banner is one picture too (the lead, 2026-12-24); its letters still answer a mouse.
    const home = render(<HubPage />).container;
    expect(home.querySelector('#top .braille-interactive-area')?.getAttribute('role')).toBe('img');
    expect(home.querySelectorAll('#top [role="button"], #top [tabindex]')).toHaveLength(0);
    expect(home.querySelectorAll('#top .braille-letter-group').length).toBeGreaterThan(0);
  });

  test('the hero words have no fade: they show at first paint', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'app/globals.css'), 'utf8');
    expect(css).toMatch(
      /\.wbd-hero h1,\s*\.wbd-hero \.intro-hero-sub,\s*\.wbd-hero \.section-label \{\s*animation: none;/,
    );
  });
});

describe('going live: sitemap and the home page link', () => {
  test('the page is in the sitemap, at the apex address', () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain('https://teachbraille.org/world-braille-day');
  });

  test('the season is December 1 through January 31 (UTC), and nothing else', () => {
    expect(isWorldBrailleDaySeason(new Date('2026-11-30T23:59:59Z'))).toBe(false);
    expect(isWorldBrailleDaySeason(new Date('2026-12-01T00:00:00Z'))).toBe(true);
    expect(isWorldBrailleDaySeason(new Date('2027-01-04T12:00:00Z'))).toBe(true);
    expect(isWorldBrailleDaySeason(new Date('2027-01-31T23:59:59Z'))).toBe(true);
    expect(isWorldBrailleDaySeason(new Date('2027-02-01T00:00:00Z'))).toBe(false);
    for (let m = 1; m <= 10; m++) expect(isWorldBrailleDaySeason(new Date(Date.UTC(2027, m, 15)))).toBe(false);
  });

  test('the home page links to the page in season only, without an em dash, and regenerates hourly', () => {
    const at = (iso: string) =>
      jest.useFakeTimers({ doNotFake: ['setTimeout', 'setInterval'] }).setSystemTime(Date.parse(iso));
    try {
      at('2026-12-10T12:00:00Z');
      const inSeason = render(<HubPage />);
      const link = inSeason.container.querySelector('.hub-hero-season a');
      expect(link?.getAttribute('href')).toBe('/world-braille-day');
      expect(link?.textContent).not.toContain('—');
      inSeason.unmount();

      at('2026-11-17T12:00:00Z');
      const outOfSeason = render(<HubPage />);
      expect(outOfSeason.container.querySelector('.hub-hero-season')).toBeNull();
      outOfSeason.unmount();
    } finally {
      jest.useRealTimers();
    }
    expect(homeRevalidate).toBe(3600);
  });

  test('World Braille Day is January 4 from midnight Eastern to midnight Hawaii, every year', () => {
    for (const y of [2027, 2028, 2031]) {
      expect(isWorldBrailleDay(new Date(Date.UTC(y, 0, 4, 4, 59)))).toBe(false);
      expect(isWorldBrailleDay(new Date(Date.UTC(y, 0, 4, 5, 0)))).toBe(true);
      expect(isWorldBrailleDay(new Date(Date.UTC(y, 0, 4, 23, 0)))).toBe(true);
      expect(isWorldBrailleDay(new Date(Date.UTC(y, 0, 5, 9, 59)))).toBe(true);
      expect(isWorldBrailleDay(new Date(Date.UTC(y, 0, 5, 10, 0)))).toBe(false);
      expect(isWorldBrailleDay(new Date(Date.UTC(y - 1, 11, 25, 12)))).toBe(false);
    }
  });

  test('from January 4 to 10 the home page wears its World Braille Day face instead of the season link; other days it does not', () => {
    const at = (iso: string) =>
      jest.useFakeTimers({ doNotFake: ['setTimeout', 'setInterval'] }).setSystemTime(Date.parse(iso));
    try {
      at('2027-01-04T15:00:00Z');
      const day = render(<HubPage />);
      const banner = day.getByRole('complementary', { name: 'World Braille Day' });
      expect(banner.textContent).toContain('Today is World Braille Day');
      expect([...banner.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
        '/world-braille-day/five-minutes',
        '/world-braille-day',
      ]);
      expect(banner.textContent).not.toContain('—');
      expect(day.container.querySelector('.hub-hero-season')).toBeNull();
      day.unmount();

      for (const iso of ['2027-01-06T15:00:00Z', '2027-01-10T23:00:00Z']) {
        at(iso);
        const week = render(<HubPage />);
        const box = week.getByRole('complementary', { name: 'World Braille Day' });
        expect(box.textContent).toContain('World Braille Day: join in this week');
        expect(box.textContent).not.toContain('Today is');
        week.unmount();
      }

      for (const iso of ['2027-01-03T15:00:00Z', '2027-01-11T15:00:00Z', '2026-12-10T12:00:00Z']) {
        at(iso);
        const other = render(<HubPage />);
        expect(other.queryByRole('complementary', { name: 'World Braille Day' })).toBeNull();
        other.unmount();
      }
    } finally {
      jest.useRealTimers();
    }
  });
});
