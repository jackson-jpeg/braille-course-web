import type { Metadata } from 'next';
import BrailleHero from '@/components/BrailleHero';
import Footer from '@/components/Footer';
import { PRICING } from '@/lib/pricing';
import { isWorldBrailleDay, isWorldBrailleDaySeason, isWorldBrailleWeek } from '@/lib/world-braille-day';
import Link from 'next/link';
import StartCourseLink from '@/components/course/StartCourseLink';
import { ALL_LESSONS } from '@/lib/course-curriculum';

// Only slugs and titles cross to the client button (see StartCourseLink).
const START_LESSONS = ALL_LESSONS.map(({ slug, title }) => ({ slug, title }));

// Regenerated hourly so the World Braille Day link appears on December 1 and goes on February 1,
// and the World Braille Day face shows from January 4 to 10, without a deploy.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: {
    absolute: 'Teach Braille: Free Practice, Courses & TVI Services | TeachBraille.org',
  },
  description:
    'Teach and learn braille with free interactive practice games, a beginner-friendly guide, summer courses, and personalized 1-on-1 instruction from Delaney Costello, a certified Teacher of the Visually Impaired.',
  alternates: { canonical: 'https://teachbraille.org' },
  openGraph: {
    title: 'Teach Braille: Free Practice, Courses & TVI Services | TeachBraille.org',
    description:
      'Learn braille with free interactive games, a step-by-step introduction, summer courses, and personalized TVI instruction from Delaney Costello.',
  },
};

export default function HubPage() {
  const now = new Date();
  const brailleDay = isWorldBrailleDay(now);
  const brailleWeek = isWorldBrailleWeek(now);
  return (
    <>
      {/* ========== HUB HERO ========== */}
      <section className="hub-hero" id="top">
        <div className="hub-hero-content">
          {brailleWeek ? <BrailleHero word="WORLD BRAILLE DAY" /> : <BrailleHero />}

          {/* Photo spot: Delaney's portrait goes here, above her name, once she picks one (.hub-hero-photo). */}

          <h1>
            <em>Delaney Costello</em>
            <br />
            Teacher of the Visually Impaired
          </h1>

          <p className="hub-hero-subtitle">Braille Instruction &amp; TVI Services</p>

          {brailleWeek && (
            <aside className="hub-hero-day" aria-label="World Braille Day">
              <p className="hub-hero-day-title">
                {brailleDay ? 'Today is World Braille Day' : 'World Braille Day: join in this week'}
              </p>
              <p className="hub-hero-day-text">
                January 4 is Louis Braille&apos;s birthday. In five minutes, six children can become a braille cell and
                spell a name.
              </p>
              <Link href="/world-braille-day/five-minutes" className="hub-hero-day-link">
                Be a braille cell
              </Link>
              <p className="hub-hero-day-more">
                <Link href="/world-braille-day">Write your name in braille</Link>
              </p>
            </aside>
          )}
          {!brailleWeek && isWorldBrailleDaySeason(now) && (
            <p className="hub-hero-season">
              <Link href="/world-braille-day">World Braille Day is January 4. Write your name in braille.</Link>
            </p>
          )}
          <div className="hub-hero-actions">
            <Link href="/appointments" className="cta-button">
              Request a session
            </Link>
            <StartCourseLink lessons={START_LESSONS} className="hub-hero-secondary" />
          </div>
        </div>
      </section>

      {/* ========== ABOUT ========== */}
      <section className="hub-about" aria-labelledby="hub-about-heading">
        <div className="hub-about-inner">
          <h2 id="hub-about-heading">Hi, I&apos;m Delaney Costello</h2>
          <p className="hub-about-text">
            I am a <strong>Teacher of the Visually Impaired</strong> with <strong>9 years of experience</strong> helping
            students and families navigate the world of visual impairment. My services include braille instruction,
            assistive technology, compensatory and daily living skills, visual efficiency, and educational team
            collaboration.
          </p>
          <p className="hub-about-text">
            Whether I&apos;m teaching a student to read braille, helping a family get started with assistive technology,
            or consulting with a school team on accommodations, my focus is always on empowering students and the people
            who support them.
          </p>

          <blockquote className="pullquote">
            <p>
              Every student and family I work with has a unique story. Being part of that journey is the most rewarding
              work I can imagine.
            </p>
          </blockquote>

          <p className="hub-about-text">
            I offer services both remotely and in person, including structured courses, one-on-one sessions, and free
            braille practice tools right here on this site.
          </p>
        </div>
      </section>

      {/* ========== BENEFIT CALLOUT ========== */}
      <section className="benefit-callout" aria-labelledby="hub-benefit-heading">
        <div className="benefit-inner">
          <div className="benefit-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
          <h2 id="hub-benefit-heading">Why Work with a TVI?</h2>
          <p>
            A Teacher of the Visually Impaired provides specialized instruction for students with visual impairments,
            including braille, assistive technology, and daily living skills. Working with a TVI ensures that a
            student&apos;s education is shaped around how they learn best.
          </p>
        </div>
      </section>

      {/* ========== CARD GRID ========== */}
      <section className="hub-cards" aria-labelledby="hub-cards-heading">
        <div className="hub-cards-inner">
          <div className="hub-cards-header">
            <h2 id="hub-cards-heading">How Can Delaney Help?</h2>
          </div>

          <div className="hub-cards-grid">
            <Link href="/intro" className="hub-card">
              <div className="hub-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </div>
              <h3>Braille Introduction</h3>
              <p>
                Braille is a core part of TVI instruction. Explore what it is, its history, and the full A–Z alphabet.
              </p>
              <span className="hub-card-cta">
                Start learning
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </Link>

            <Link href="/learn" className="hub-card">
              <div className="hub-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </div>
              <h3>Free Braille Course</h3>
              <p>
                A free, self-paced course from the six-dot cell to Grade&nbsp;2 contractions. Write every character
                yourself. No account needed.
              </p>
              <span className="hub-card-cta">
                Start the course
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </Link>

            <Link href="/summer" className="hub-card">
              <div className="hub-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <h3>Summer Braille Course</h3>
              <p>
                {PRICING.courseDuration} remote braille course, Summer 2027. Live instruction with personalized
                feedback.
              </p>
              <span className="hub-card-cta">
                Learn more
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </Link>

            <Link href="/appointments" className="hub-card">
              <div className="hub-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="17" y1="11" x2="23" y2="11" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                </svg>
              </div>
              <h3>1-on-1 Sessions</h3>
              <p>
                Personalized support in braille, assistive technology, compensatory skills, and more, tailored to your
                pace and goals.
              </p>
              <span className="hub-card-cta">
                Request a session
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </Link>

            <Link href="/games" className="hub-card">
              <div className="hub-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="10,8 16,12 10,16" />
                </svg>
              </div>
              <h3>Interactive Braille Practice</h3>
              <p>Free braille practice with interactive activities: Word Game, Dot Explorer, Hangman, and more.</p>
              <span className="hub-card-cta">
                Start practicing
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
