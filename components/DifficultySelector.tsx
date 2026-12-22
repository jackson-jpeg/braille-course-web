'use client';

import { type Difficulty } from '@/lib/progress-types';
import { DIFFICULTY_INFO } from '@/lib/difficulty-settings';
import type { GameId } from '@/lib/progress-types';

interface DifficultySelectorProps {
  /** Kept so callers stay unchanged; levels no longer depend on a game's wins. */
  gameId: GameId;
  current: Difficulty;
  onChange: (d: Difficulty) => void;
}

const LEVELS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

/** Every level is open from the start (Jackson, 2026-12-14, for Seedlings Braille Books). */
export default function DifficultySelector({ current, onChange }: DifficultySelectorProps) {
  return (
    <div className="difficulty-selector" role="radiogroup" aria-label="Difficulty level">
      {LEVELS.map((level) => {
        const info = DIFFICULTY_INFO[level];
        return (
          <button
            key={level}
            type="button"
            className={`difficulty-pill ${current === level ? 'active' : ''}`}
            onClick={() => onChange(level)}
            role="radio"
            aria-checked={current === level}
            title={info.description}
          >
            {info.label}
          </button>
        );
      })}
    </div>
  );
}
