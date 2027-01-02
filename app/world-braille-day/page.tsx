import type { Metadata } from 'next';
import Link from 'next/link';
import BrailleHero from '@/components/BrailleHero';
import Footer from '@/components/Footer';
import NameInBraille from '@/components/NameInBraille';
import { APP_STORE_URL, CLASSROOM_PATHS, resolveStep } from '@/lib/world-braille-day';

/*
 * In app/sitemap.ts; the home page links here from December 1 to January 31 and shows its World Braille Day face from January 4 to 10.
 * "What the day is": facts from UN A/RES/73/161 (first observed 2019) and Britannica (born 1809, blind at three, code
 * at fifteen). Jackson 2026-12-07 (Inbox bb43e176): go ahead without Delaney's reply.
 * The lead's brief (2026-12-23): one page a teacher shares with a class, the name box first, credited to Delaney,
 * the hero words shown at first paint (no fade), printable on one sheet, no name stored or sent.
 */

export const metadata: Metadata = {
  title: 'World Braille Day Activities for Braille Literacy Month',
  description:
    'Free World Braille Day and Braille Literacy Month activities for January: write a name or message in braille, print or share a name card, and follow a ten minute, thirty minute or one week classroom path. No account needed.',
  alternates: { canonical: 'https://teachbraille.org/world-braille-day' },
  openGraph: {
    title: 'World Braille Day Activities for Braille Literacy Month | TeachBraille.org',
    description:
      'Write a name in braille, print it, and try a ten minute, thirty minute or one week classroom path. Free, no account needed.',
  },
};

export default function WorldBrailleDayPage() {
  return (
    <div className="wbd-page">
      {/* ========== HERO ========== */}
      <section className="intro-hero wbd-hero" id="top">
        <div className="intro-hero-content">
          <BrailleHero word="WORLD BRAILLE DAY" still />
          <div className="section-label">January 4 and Braille Literacy Month</div>
          <h1>
            World Braille <em>Day</em>
          </h1>
          <p className="intro-hero-sub">
            Type your name and see it in braille, dot by dot. Print it on a card, share it with your class, then try the
            first free lesson.
          </p>
          <p className="wbd-byline">From Delaney Costello, Teacher of the Visually Impaired</p>
        </div>
      </section>

      {/* ========== NAME BOX, PRINTABLE CARD, LESSON 1 ========== */}
      <NameInBraille />

      {/* ========== WHAT THE DAY IS ========== */}
      <section className="wbd-section" id="what-the-day-is" aria-labelledby="wbd-day-heading">
        <div className="wbd-inner">
          <h2 id="wbd-day-heading">What the day is</h2>
          <p className="wbd-text">
            January 4 is Louis Braille&apos;s birthday. He was born in France in 1809 and lost his sight at age three.
            At fifteen, as a student at a school for blind children in Paris, he worked out the six-dot code that blind
            people around the world still use to read and write. Since 2019 the United Nations has marked his birthday
            as World Braille Day, and many schools and libraries in the United States keep all of January as Braille
            Literacy Month. It is a good time to remember that braille is how blind people read and write for
            themselves.
          </p>
        </div>
      </section>

      {/* ========== CLASSROOM PATHS ========== */}
      <section className="wbd-section" id="classroom-paths" aria-labelledby="wbd-paths-heading">
        <div className="wbd-inner wbd-inner--wide">
          <h2 id="wbd-paths-heading">Ten minutes, thirty minutes, a week</h2>
          <p className="wbd-text">
            Three ready paths made from the lessons and games already on this site. Each lesson takes about ten minutes.
          </p>
          <p className="wbd-text">
            Only five minutes? <Link href="/world-braille-day/five-minutes">Be a braille cell</Link>: six children take
            six seats and spell a name, from one phone or one printed page.
          </p>
          <p className="wbd-text">
            Teaching on January 4 with sighted children and braille readers together? The{' '}
            <Link href="/world-braille-day/class-pack">class pack</Link> has a twenty minute lesson, a large print
            sheet, braille files to emboss, and an egg carton braille sheet for a room with no embosser.
          </p>
          <div className="wbd-paths">
            {CLASSROOM_PATHS.map((p) => (
              <article key={p.id} className="wbd-path" aria-labelledby={`wbd-path-${p.id}`}>
                <h3 id={`wbd-path-${p.id}`}>{p.title}</h3>
                <p>{p.summary}</p>
                <ol className="wbd-path-steps">
                  {p.steps.map((s, i) => {
                    const step = resolveStep(s);
                    return (
                      <li key={i}>
                        {step.when && <span className="wbd-path-when">{step.when}: </span>}
                        <Link href={step.href}>{step.label}</Link>
                      </li>
                    );
                  })}
                </ol>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FOR TEACHERS ========== */}
      <section className="wbd-section" id="for-teachers" aria-labelledby="wbd-teachers-heading">
        <div className="wbd-inner">
          <h2 id="wbd-teachers-heading">For teachers</h2>
          <ul className="wbd-list">
            <li>
              <strong>One screen.</strong> Put this page on the board. The class calls out each letter while one person
              types, then reads the dot numbers back.
            </li>
            <li>
              <strong>Pairs.</strong> One partner reads dot numbers aloud from a name card; the other works out the
              letters.
            </li>
            <li>
              <strong>Homework.</strong> Send the link. The lessons and games work on phones, tablets and computers, and
              progress is kept on each device.
            </li>
          </ul>
          <p className="wbd-text">
            There are no accounts, no sign-up and nothing to install. The lessons start with uncontracted braille, where
            every letter is spelled out, and go on to the most common one-cell contractions; they do not cover the whole
            of contracted braille. Printed and on-screen dots are for learning the patterns by sight. To feel braille,
            use a braille book, labeler or embosser.
          </p>
        </div>
      </section>

      {/* ========== TAKE IT WITH YOU ========== */}
      <section className="wbd-section" id="take-it-with-you" aria-labelledby="wbd-take-heading">
        <div className="wbd-inner">
          <h2 id="wbd-take-heading">Take it with you</h2>
          <ul className="wbd-list">
            <li>
              <strong>The TeachBraille app.</strong> The same lessons and games, free on iPhone and iPad.{' '}
              <a href={APP_STORE_URL}>Get it on the App Store</a>.
            </li>
            <li>
              <strong>Lessons with a teacher.</strong> Delaney Costello, a certified Teacher of the Visually Impaired,
              teaches braille one to one. <Link href="/services">See her services</Link>.
            </li>
          </ul>
        </div>
      </section>

      <Footer />
    </div>
  );
}
