import { Metadata } from 'next';
import Link from 'next/link';
import BrailleHero from '@/components/BrailleHero';
import Footer from '@/components/Footer';
import ProgressDashboard from '@/components/ProgressDashboard';
import DailyChallengeBanner from '@/components/DailyChallenge';
import StreakBadge from '@/components/StreakBadge';
import CourseNudge from '@/components/CourseNudge';
import ActivityConsentNote from '@/components/ActivityConsentNote';
import GamesHashForward from '@/components/GamesHashForward';
import { GAMES } from '@/lib/games/catalog';

export const metadata: Metadata = {
  title: 'Free Braille Practice Games: 16 Interactive Activities',
  description:
    'Teach and learn braille with 16 free interactive games. Practice letters, capitals, numbers, punctuation, contractions, and sentences with Word Game, Dot Explorer, Hangman, Speed Match and more.',
  alternates: { canonical: 'https://teachbraille.org/games' },
  openGraph: {
    title: 'Free Braille Practice Games: 16 Interactive Activities | TeachBraille.org',
    description:
      'Learn braille with 16 free interactive games, from letter recognition to full sentence decoding. No account needed.',
  },
};

/** The games index (UX pass item 4, 2026-12-04): one card per game, each game on its own page. */
export default function GamesPage() {
  return (
    <>
      <GamesHashForward />

      <section className="games-hero" id="top">
        <div className="games-hero-content">
          <BrailleHero word="INTERACTIVE" easterEggs />
          <div className="section-label">Interactive Learning</div>
          <h1>
            Braille <em>games</em>
          </h1>
          <p className="games-hero-sub">Practice and build your braille skills with {GAMES.length} games.</p>
          <p className="games-hero-sub">
            For adults: learn at your own pace, for work, for someone you love or for yourself, with no account.
          </p>
          <p className="games-hero-sub">For kids: short rounds, a daily challenge and a streak to keep.</p>
          <p className="games-hero-practice">
            New to the letters? Start with <Link href="/practice">Meet the Six</Link>, a guided path through the whole
            alphabet.
          </p>
          <StreakBadge />
          <CourseNudge />
        </div>
      </section>

      <ActivityConsentNote />
      <DailyChallengeBanner />

      <section className="games-index" aria-labelledby="games-index-title">
        <h2 id="games-index-title" className="games-index-title">
          Choose a game
        </h2>
        <ul className="games-index-grid">
          {GAMES.map((g) => (
            <li key={g.id}>
              <Link href={`/games/${g.id}`} className="games-index-card">
                <span className="games-index-skill">{g.skill}</span>
                <span className="games-index-name">{g.name}</span>
                <span className="games-index-blurb">{g.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <ProgressDashboard />

      <Footer />
    </>
  );
}
