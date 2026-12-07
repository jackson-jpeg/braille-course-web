import { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import BrailleHero from '@/components/BrailleHero';
import AppointmentRequestForm from '@/components/AppointmentRequestForm';
import { FINANCIAL_ASSISTANCE_LINE, sessionTermsLine } from '@/lib/sessions';

export const metadata: Metadata = {
  title: 'Request a Braille Session: 1-on-1 TVI Instruction',
  description:
    'Learn braille at your own pace with personalized 1-on-1 instruction from Delaney Costello, a certified Teacher of the Visually Impaired. Request a session and Delaney will get back to you within 24 hours.',
  alternates: { canonical: 'https://teachbraille.org/appointments' },
  openGraph: {
    title: 'Request a Braille Session: 1-on-1 TVI Instruction | TeachBraille.org',
    description: 'Personalized braille instruction at your own pace from a certified Teacher of the Visually Impaired.',
  },
};

const CALENDLY_URL = process.env.NEXT_PUBLIC_CALENDLY_URL;

export default function AppointmentsPage() {
  const terms = sessionTermsLine();
  return (
    <>
      {/* ========== HERO ========== */}
      <section className="appointments-hero" id="top">
        <div className="appointments-hero-content">
          <BrailleHero word="REQUEST A SESSION" />
          <div className="section-label">1-on-1 Instruction</div>
          <h1>
            Request a <em>Session</em>
          </h1>
          <p className="appointments-hero-sub">
            Personalized braille instruction tailored to your pace, your goals, and your schedule. Send a request and
            Delaney gets back to you within 24 hours to plan your first session.
          </p>
          {terms && <p className="appointments-hero-terms">{terms}</p>}
          {terms && <p className="appointments-hero-assist">{FINANCIAL_ASSISTANCE_LINE}</p>}
        </div>
      </section>

      {/* ========== MEET DELANEY ========== */}
      <section className="appointments-about" aria-labelledby="appt-about-heading">
        <div className="appointments-about-inner">
          <h2 id="appt-about-heading">Delaney Costello</h2>
          <p className="appointments-about-text">
            Delaney is a <strong>Teacher of the Visually Impaired</strong> with{' '}
            <strong>9 years of teaching experience</strong>: 6 years in person and 3 years in a hybrid of in-person and
            remote services.
          </p>
          <p className="appointments-about-text">
            Whether you&apos;re a parent wanting to connect with your child, a family member hoping to read alongside a
            loved one, or a professional building braille skills, Delaney tailors every session to meet you where you
            are.
          </p>
        </div>
      </section>

      {/* ========== WHY PRIVATE SESSIONS ========== */}
      <section className="appointments-why" aria-labelledby="appt-why-heading">
        <div className="appointments-why-inner">
          <h2 id="appt-why-heading">Why Choose Private Sessions?</h2>
          <div className="appointments-why-grid">
            <div className="appointments-why-item">
              <div className="appointments-why-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12,6 12,12 16,14" />
                </svg>
              </div>
              <h3>Learn at Your Own Pace</h3>
              <p>
                Every minute is focused on your progress. No need to keep up with a group or wait for others to catch
                up.
              </p>
            </div>
            <div className="appointments-why-item">
              <div className="appointments-why-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </div>
              <h3>Curriculum Built Around You</h3>
              <p>
                Lessons are tailored to your specific goals, whether that&apos;s reading to your child, writing notes,
                or building professional skills.
              </p>
            </div>
            <div className="appointments-why-item">
              <div className="appointments-why-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <h3>Flexible Commitment</h3>
              <p>No 8-week commitment required. Book sessions as you need them, on a schedule that works for you.</p>
            </div>
          </div>
          <div className="appointments-who">
            <h3>Who Are Sessions For?</h3>
            <p>
              Parents, family members, educators, paraprofessionals, and anyone interested in learning Unified English
              Braille. No prior experience needed.
            </p>
          </div>
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section className="appointments-how" aria-labelledby="how-heading">
        <div className="appointments-how-inner">
          <h2 id="how-heading">How It Works</h2>
          <div className="appointments-steps">
            <div className="appointments-step">
              <div className="appointments-step-number" aria-hidden="true">
                1
              </div>
              <h3>Send a Request</h3>
              <p>Fill in the short form below with your name, email and goals. A phone number is optional.</p>
            </div>
            <div className="appointments-step">
              <div className="appointments-step-number" aria-hidden="true">
                2
              </div>
              <h3>Plan Your Sessions</h3>
              <p>Delaney emails or calls you back within 24 hours to discuss scheduling and a plan tailored to you.</p>
            </div>
            <div className="appointments-step">
              <div className="appointments-step-number" aria-hidden="true">
                3
              </div>
              <h3>Start Learning</h3>
              <p>Meet via video call and begin building your braille skills.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========== BOOKING / CTA ========== */}
      <section className="appointments-booking" aria-labelledby="booking-heading">
        <div className="appointments-booking-inner">
          <h2 id="booking-heading">Request a Session</h2>
          {CALENDLY_URL ? (
            <div className="calendly-embed">
              <iframe
                src={CALENDLY_URL}
                width="100%"
                height="700"
                style={{ border: 0 }}
                title="Request a session"
                loading="lazy"
              />
            </div>
          ) : (
            <AppointmentRequestForm />
          )}
        </div>
      </section>

      {/* ========== CROSS-LINK ========== */}
      <section className="appointments-crosslink">
        <div className="appointments-crosslink-inner">
          <p>
            Looking for a group course? <Link href="/summer">View the Summer Braille Course &rarr;</Link>
          </p>
        </div>
      </section>

      <Footer />
    </>
  );
}
