/**
 * Lesson 1 says the dots beside the writer's target (describeCell); later lessons do not, because they
 * test recall (Jackson approved, Inbox 63387cb7, 2026-12-07).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import BraillerInput, { cellPhrase, rightPhrase } from '@/components/course/BraillerInput';
import { ALL_LESSONS } from '@/lib/course-curriculum';
import { describeCell } from '@/lib/braille/prose';

describe('lesson 1 dot hint', () => {
  test('only lesson 1 turns it on', () => {
    expect(ALL_LESSONS[0].slug).toBe('the-braille-cell');
    expect(ALL_LESSONS.filter((l) => l.drillShowsDots).map((l) => l.slug)).toEqual(['the-braille-cell']);
  });

  test('every lesson 1 target shows its dots, from lib/braille/prose', () => {
    for (const target of ALL_LESSONS[0].chars) {
      const { container, unmount } = render(
        <BraillerInput target={target} solved={false} onSolved={() => {}} showDots />,
      );
      const hint = container.querySelector('.brailler-prompt-dots');
      expect(hint?.textContent).toBe(`, ${describeCell(target.cells[0])}`);
      unmount();
    }
  });

  test('without showDots the prompt stays "Write: a" with no dots', () => {
    const target = ALL_LESSONS[1].chars[0];
    const { container } = render(<BraillerInput target={target} solved={false} onSolved={() => {}} />);
    expect(container.querySelector('.brailler-prompt-dots')).toBeNull();
    expect(screen.getByText('Write:')).toBeTruthy();
  });
});

describe('Show me (lessons after lesson 1)', () => {
  test('reveals the current dots on request, says them, and counts the character as not first try', () => {
    const target = ALL_LESSONS[1].chars[0];
    const onSolved = jest.fn();
    const { container } = render(<BraillerInput target={target} solved={false} onSolved={onSolved} />);
    expect(container.querySelector('.brailler-prompt-dots')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }));
    expect(container.querySelector('.brailler-prompt-dots')?.textContent).toBe(`, ${describeCell(target.cells[0])}`);
    expect(screen.getByRole('status').textContent).toBe(
      `“${target.print}” is ${describeCell(target.cells[0])}. Raise those dots, then check.`,
    );
    expect((screen.getByRole('button', { name: 'Show me' }) as HTMLButtonElement).disabled).toBe(true);
    for (const d of target.cells[0]) fireEvent.click(screen.getByRole('button', { name: `Dot ${d}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(onSolved).toHaveBeenCalledWith(false);
  });

  test('on a multi-cell target it reveals one cell at a time', () => {
    const target = ALL_LESSONS.flatMap((l) => l.chars).find((c) => c.cells.length > 1)!;
    const { container } = render(<BraillerInput target={target} solved={false} onSolved={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }));
    expect(container.querySelector('.brailler-prompt-dots')?.textContent).toBe(`, ${describeCell(target.cells[0])}`);
    for (const d of target.cells[0]) fireEvent.click(screen.getByRole('button', { name: `Dot ${d}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Check cell' }));
    // The next cell starts hidden again, with Show me offered again.
    expect(container.querySelector('.brailler-prompt-dots')).toBeNull();
    expect((screen.getByRole('button', { name: 'Show me' }) as HTMLButtonElement).disabled).toBe(false);
  });

  test('lesson 1, which always shows the dots, has no Show me; a solved writer has none', () => {
    const target = ALL_LESSONS[0].chars[0];
    const { unmount } = render(<BraillerInput target={target} solved={false} onSolved={() => {}} showDots />);
    expect(screen.queryByRole('button', { name: 'Show me' })).toBeNull();
    unmount();
    render(<BraillerInput target={ALL_LESSONS[1].chars[0]} solved onSolved={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Show me' })).toBeNull();
  });
});

test('the target and its dots are one inline run, so a long name wraps as text (capital letter indicator)', () => {
  const target = ALL_LESSONS.flatMap((l) => l.chars).find((c) => c.print === 'capital letter indicator')!;
  const { container } = render(<BraillerInput target={target} solved={false} onSolved={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Show me' }));
  const run = container.querySelector('.brailler-prompt > .brailler-prompt-target')!;
  expect(run.querySelector('.brailler-prompt-char')?.textContent).toBe('capital letter indicator');
  expect(run.querySelector('.brailler-prompt-dots')?.textContent).toBe(`, ${describeCell(target.cells[0])}`);
});

describe('multi-cell messages name the cell once', () => {
  test('a sign: "Cell 1 of the capitalized word indicator", not "Cell 1 (the ..., cell 1)"', () => {
    const target = ALL_LESSONS.flatMap((l) => l.chars).find((c) => c.print === 'capitalized word indicator')!;
    render(<BraillerInput target={target} solved={false} onSolved={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show me' }));
    expect(screen.getByRole('status').textContent).toBe(
      `Cell 1 of the capitalized word indicator is ${describeCell(target.cells[0])}. Raise those dots, then check.`,
    );
    for (const d of target.cells[0]) fireEvent.click(screen.getByRole('button', { name: `Dot ${d}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Check cell' }));
    expect(screen.getByRole('status').textContent).toBe(
      'Cell 1 of the capitalized word indicator is right. Now write cell 2 of 2.',
    );
  });

  test('cells with their own names keep them', () => {
    expect(cellPhrase('letter b', 1)).toBe('Cell 2 (the letter b)');
    expect(rightPhrase('grade 1 indicator', 0)).toBe('Cell 1 is right: the grade 1 indicator.');
    expect(cellPhrase('dash, cell 2', 1)).toBe('Cell 2 of the dash');
  });
});
