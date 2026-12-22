import type { Metadata } from 'next';
import type { ComponentType } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import AchievementToast from '@/components/AchievementToast';
import GameErrorBoundary from '@/components/GameErrorBoundary';
import ActivityConsentNote from '@/components/ActivityConsentNote';
import { GAMES, gameById } from '@/lib/games/catalog';
import { GAME_ABOUT } from '@/lib/games/about';
import { getLessonBySlug } from '@/lib/course-curriculum';

function GameSkeleton() {
  return (
    <div className="game-skeleton" aria-label="Loading game…" role="status">
      <div className="game-skeleton-shimmer" />
    </div>
  );
}

/** Each game's component and the section class it has always been styled under. */
// Two games take optional props (a fixed level, used inside lessons); here they run with none.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VIEWS: Record<string, { Game: ComponentType<any>; section: string }> = {
  wordgame: {
    Game: dynamic(() => import('@/components/BrailleWordGame'), { loading: GameSkeleton }),
    section: 'wordgame-section',
  },
  explorer: {
    Game: dynamic(() => import('@/components/BrailleDotExplorer'), { loading: GameSkeleton }),
    section: 'explorer-section',
  },
  hangman: {
    Game: dynamic(() => import('@/components/BrailleHangman'), { loading: GameSkeleton }),
    section: 'hangman-section',
  },
  speedmatch: {
    Game: dynamic(() => import('@/components/BrailleSpeedMatch'), { loading: GameSkeleton }),
    section: 'speedmatch-section',
  },
  memorymatch: {
    Game: dynamic(() => import('@/components/BrailleMemoryMatch'), { loading: GameSkeleton }),
    section: 'memorymatch-section',
  },
  'contraction-sprint': {
    Game: dynamic(() => import('@/components/BrailleContractionSprint'), { loading: GameSkeleton }),
    section: 'csprint-section',
  },
  'number-sense': {
    Game: dynamic(() => import('@/components/BrailleNumberSense'), { loading: GameSkeleton }),
    section: 'numsense-section',
  },
  'capital-quest': {
    Game: dynamic(() => import('@/components/BrailleCapitalQuest'), { loading: GameSkeleton }),
    section: 'cgame-section',
  },
  'number-lock': {
    Game: dynamic(() => import('@/components/BrailleNumberLock'), { loading: GameSkeleton }),
    section: 'cgame-section cgame-section--alt',
  },
  'punctuation-detective': {
    Game: dynamic(() => import('@/components/BraillePunctuationDetective'), { loading: GameSkeleton }),
    section: 'cgame-section',
  },
  'brailler-challenge': {
    Game: dynamic(() => import('@/components/BraillerChallenge'), { loading: GameSkeleton }),
    section: 'cgame-section cgame-section--alt',
  },
  'reflex-dots': {
    Game: dynamic(() => import('@/components/BrailleReflexDots'), { loading: GameSkeleton }),
    section: 'reflex-section',
  },
  sequence: {
    Game: dynamic(() => import('@/components/BrailleSequence'), { loading: GameSkeleton }),
    section: 'seq-section',
  },
  'sentence-decoder': {
    Game: dynamic(() => import('@/components/BrailleSentenceDecoder'), { loading: GameSkeleton }),
    section: 'decoder-section',
  },
  bingo: {
    Game: dynamic(() => import('@/components/BrailleBingo'), { loading: GameSkeleton }),
    section: 'bingo-section',
  },
  rain: { Game: dynamic(() => import('@/components/BrailleRain'), { loading: GameSkeleton }), section: 'rain-section' },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return GAMES.map((g) => ({ slug: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const game = gameById((await params).slug);
  if (!game) return {};
  const url = `https://teachbraille.org/games/${game.id}`;
  return {
    title: `${game.name}: Free Braille Practice Game`,
    description: `${game.blurb} Free, no account needed.`,
    alternates: { canonical: url },
    openGraph: { title: `${game.name} | TeachBraille.org`, description: game.blurb, url },
  };
}

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = gameById(slug);
  const view = VIEWS[slug];
  if (!game || !view) notFound();
  const i = GAMES.findIndex((g) => g.id === slug);
  const next = GAMES[(i + 1) % GAMES.length];
  const { Game } = view;
  const about = GAME_ABOUT[game.id];
  const lesson = getLessonBySlug(about.lesson);
  const url = `https://teachbraille.org/games/${game.id}`;
  const gameJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: game.name,
    description: `${game.blurb} ${about.howToPlay}`,
    url,
    learningResourceType: 'Game',
    teaches: game.skill,
    inLanguage: 'en',
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'Course',
      name: 'Learn Braille: Free Self-Paced Course',
      url: 'https://teachbraille.org/learn',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(gameJsonLd) }} />
      <AchievementToast />
      {/* The game draws its own visible title; this names the page for screen readers and search. */}
      <h1 className="sr-only">
        {game.name}: braille practice game. {game.blurb}
      </h1>
      <nav className="game-page-nav" aria-label="Games">
        <Link href="/games" className="game-page-back">
          ← All games
        </Link>
        <Link href={`/games/${next.id}`} className="game-page-next">
          Next: {next.name} →
        </Link>
      </nav>
      <ActivityConsentNote />
      <section className={view.section} id={game.id} aria-label={game.name}>
        <GameErrorBoundary gameName={game.name}>
          <Game />
        </GameErrorBoundary>
      </section>
      <section className="game-about" aria-labelledby="game-about-heading">
        <h2 id="game-about-heading">How to play {game.name}</h2>
        <p>{about.howToPlay}</p>
        <p>{about.controls}</p>
        {about.levels && (
          <>
            <h3>Levels</h3>
            <p>Every level is open from your first visit: start wherever suits you.</p>
            <dl className="game-about-levels">
              <dt>Beginner</dt>
              <dd>{about.levels.beginner}</dd>
              <dt>Intermediate</dt>
              <dd>{about.levels.intermediate}</dd>
              <dt>Advanced</dt>
              <dd>{about.levels.advanced}</dd>
            </dl>
          </>
        )}
        {lesson && (
          <p>
            New to this? The free lesson <Link href={`/learn/${lesson.slug}`}>{lesson.title}</Link> teaches it step by
            step.
          </p>
        )}
        <p>Free, with no account needed. Your progress stays on this device.</p>
      </section>
      <Footer />
    </>
  );
}
