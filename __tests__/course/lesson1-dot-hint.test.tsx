/**
 * Lesson 1 says the dots beside the writer's target (describeCell); later lessons do not, because they
 * test recall (Jackson approved, Inbox 63387cb7, 2026-12-07).
 */
import { render, screen } from '@testing-library/react';
import BraillerInput from '@/components/course/BraillerInput';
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
