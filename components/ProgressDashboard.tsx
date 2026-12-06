'use client';

import { useState, useEffect } from 'react';
import { getGameMastery, getTotalGamesPlayed, getTotalWins } from '@/lib/progress-storage';
import { getStreakInfo } from '@/lib/streak-tracker';
import type { GameId } from '@/lib/progress-types';

const GAME_INFO: { id: GameId; label: string; anchor: string }[] = [
  { id: 'wordgame', label: 'Word Game', anchor: '/games/wordgame' },
  { id: 'explorer', label: 'Dot Explorer', anchor: '/games/explorer' },
  { id: 'hangman', label: 'Hangman', anchor: '/games/hangman' },
  { id: 'speedmatch', label: 'Speed Match', anchor: '/games/speedmatch' },
  { id: 'memorymatch', label: 'Memory Match', anchor: '/games/memorymatch' },
  { id: 'contraction-sprint', label: 'Contraction Sprint', anchor: '/games/contraction-sprint' },
  { id: 'number-sense', label: 'Number Sense', anchor: '/games/number-sense' },
  { id: 'reflex-dots', label: 'Reflex Dots', anchor: '/games/reflex-dots' },
  { id: 'sequence', label: 'Sequence', anchor: '/games/sequence' },
  { id: 'sentence-decoder', label: 'Sentence Decoder', anchor: '/games/sentence-decoder' },
  { id: 'bingo', label: 'Braille Bingo', anchor: '/games/bingo' },
  { id: 'rain', label: 'Braille Rain', anchor: '/games/rain' },
  { id: 'capital-quest', label: 'Capital Quest', anchor: '/games/capital-quest' },
  { id: 'number-lock', label: 'Number Lock', anchor: '/games/number-lock' },
  { id: 'punctuation-detective', label: 'Punctuation Detective', anchor: '/games/punctuation-detective' },
  { id: 'brailler-challenge', label: 'Brailler Challenge', anchor: '/games/brailler-challenge' },
];

function ProgressRing({ progress, size = 48 }: { progress: number; size?: number }) {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} className="progress-ring" aria-hidden="true">
      <circle
        className="progress-ring-bg"
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <circle
        className="progress-ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export default function ProgressDashboard() {
  const [mounted, setMounted] = useState(false);
  const [totalPlayed, setTotalPlayed] = useState(0);
  const [totalWins, setTotalWins] = useState(0);
  const [streakInfo, setStreakInfo] = useState({
    currentStreak: 0,
    longestStreak: 0,
    isActiveToday: false,
    freezesAvailable: 0,
  });
  const [masteries, setMasteries] = useState<Record<GameId, number>>({} as Record<GameId, number>);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTotalPlayed(getTotalGamesPlayed());
    setTotalWins(getTotalWins());
    setStreakInfo(getStreakInfo());

    const m: Partial<Record<GameId, number>> = {};
    for (const game of GAME_INFO) {
      m[game.id] = getGameMastery(game.id);
    }
    setMasteries(m as Record<GameId, number>);
  }, []);

  if (!mounted || totalPlayed === 0) return null;

  const overallMastery = Math.round(Object.values(masteries).reduce((s, v) => s + v, 0) / GAME_INFO.length);

  return (
    <div className="progress-dashboard">
      <div className="progress-dashboard-header">
        <div className="progress-dashboard-summary">
          <ProgressRing progress={overallMastery} size={52} />
          <span className="sr-only">{overallMastery}% mastered</span>
          <div className="progress-dashboard-stats">
            <span className="progress-dashboard-label">Your Progress</span>
            <span className="progress-dashboard-numbers">
              {totalWins} wins · {totalPlayed} played
              {streakInfo.currentStreak > 0 && (
                <>
                  {' '}
                  · <span className="progress-streak-badge">{streakInfo.currentStreak} day streak</span>
                </>
              )}
            </span>
          </div>
        </div>
        <button
          className="progress-dashboard-toggle"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse progress' : 'Expand progress'}
        >
          {expanded ? '▲' : '▼'}
        </button>
      </div>

      {expanded && (
        <div className="progress-dashboard-grid">
          {GAME_INFO.map((game) => {
            const m = masteries[game.id] || 0;
            return (
              <a key={game.id} href={game.anchor} className="progress-game-card">
                <ProgressRing progress={m} size={40} />
                <span className="sr-only">
                  {game.label}: {m}% mastered
                </span>
                <div className="progress-game-info">
                  <span className="progress-game-name">{game.label}</span>
                  <span className="progress-game-pct" aria-hidden="true">
                    {m}%
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
