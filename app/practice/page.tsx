import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import PracticePath from '@/components/practice/PracticePath';
import { PRACTICE_WORLDS, worldRange } from '@/lib/games/path';

const URL = 'https://teachbraille.org/practice';

export const metadata: Metadata = {
  title: 'Meet the Six: Free Braille Letter Practice',
  description:
    'Learn the braille alphabet one letter at a time with the six dot positions of the cell. Free, with no account needed.',
  alternates: { canonical: URL },
  openGraph: { title: 'Meet the Six | TeachBraille.org', url: URL },
};

export default function PracticePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: 'Meet the Six: braille letter practice',
    description: `Learn the braille letters ${PRACTICE_WORLDS.map(worldRange).join(', then ')} by building each cell from its six dot positions.`,
    url: URL,
    learningResourceType: 'Practice',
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="practice-hero">
        <h1>Braille letter practice</h1>
        <p>
          A braille cell has six dot positions. Here they are the Six, and every letter is a team of them standing up.
          Build each letter yourself, a few at a time, with a quick Speed Match round after every two stops.
        </p>
        <p>
          {PRACTICE_WORLDS.map((w) => `World ${w.id}: letters ${worldRange(w)}`).join('. ')}. Free, with no account
          needed. Your progress stays on this device. For the full course, see <Link href="/learn">Learn Braille</Link>.
        </p>
      </section>
      <section className="practice-section" aria-label="Practice">
        <PracticePath />
      </section>
      <Footer />
    </>
  );
}
