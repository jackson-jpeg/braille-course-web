import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import { PRICING, formatPrice } from '@/lib/pricing';

export const metadata: Metadata = {
  title: 'Policies',
  description: 'Refund policy, privacy policy, and terms of service for TeachBraille.org summer braille courses.',
  alternates: { canonical: 'https://teachbraille.org/policies' },
  openGraph: {
    title: 'Policies | TeachBraille.org',
    description: 'Refund policy, privacy policy, and terms of service for TeachBraille.org summer braille courses.',
  },
};

export default function PoliciesPage() {
  return (
    <>
      <div className="policies-page">
        <div className="policies-hero">
          <h1>Policies</h1>
          <p>Refund policy, privacy policy, and terms of service for TeachBraille.org.</p>
        </div>

        <div className="policies-content">
          {/* Refund Policy */}
          <section id="refunds" className="policy-section">
            <h2>Refund &amp; Cancellation Policy</h2>

            <h3>
              Deposit Plan ({formatPrice(PRICING.deposit)} deposit + {formatPrice(PRICING.balance)} balance)
            </h3>
            <ul>
              <li>
                <strong>Cancel before {PRICING.balanceDueDate}:</strong> Full {formatPrice(PRICING.deposit)} deposit
                refunded.
              </li>
              <li>
                <strong>After {PRICING.balanceDueDate}</strong> (once the {formatPrice(PRICING.balance)} balance is
                charged): Non-refundable.
              </li>
            </ul>

            <h3>Pay-in-Full Plan ({formatPrice(PRICING.full)})</h3>
            <ul>
              <li>
                <strong>Cancel 30+ days before {PRICING.courseStartDate}:</strong> Full refund.
              </li>
              <li>
                <strong>Within 30 days of {PRICING.courseStartDate}:</strong> Non-refundable.
              </li>
            </ul>

            <h3>How to Request a Refund</h3>
            <p>
              Email <a href="mailto:Delaney@TeachBraille.org">Delaney@TeachBraille.org</a> with your name and enrollment
              details. Approved refunds are processed back to the original payment method within 5–10 business days.
            </p>
          </section>

          {/* Privacy Policy */}
          <section id="privacy" className="policy-section">
            <h2>Privacy Policy</h2>
            <p>
              <em>Effective date: November 17, 2026</em>
            </p>

            <h3>Data We Collect</h3>
            <p>
              When you enroll, we collect your email address through Stripe Checkout. We do <strong>not</strong> store
              credit card numbers or payment details on our servers. All payment processing is handled securely by
              Stripe.
            </p>

            <h3>Free Course and Games</h3>
            <p>
              Your lesson, game and letter practice progress is saved in your own browser. Anonymous activity counting
              is off unless you turn it on: only if you choose &ldquo;Get Started&rdquo; at the end of the welcome box
              on the games page does the site also record anonymous activity (which lessons are started and finished,
              and which games are played) under a random ID stored on your device. Letter practice is only counted: each
              time a practice stop is started or finished, the site records which stop it was and when, with no ID, no
              cookie and no IP address, so nothing links one count to another or to you. Choosing &ldquo;Skip
              tracking&rdquo;, closing the box or pressing Escape leaves all of it off, and no ID is kept. The activity
              is never linked to your name or email, and is used only to improve the course.
            </p>

            <h3 id="visitor-analytics">Visitor Analytics</h3>
            <p>
              We count visits to this website with Umami, running on our own server, so nothing goes to an analytics
              company. It sets no cookies and does not follow you to other sites. For each visit it records the page,
              the referring site, your browser, operating system, device type, screen size, language and an approximate
              location (country, region and city, worked out from your IP address; the address itself is not stored).
              Visit records are deleted after 24 months.
            </p>

            <h3 id="cookies">Cookies, Browser Storage and Do Not Track</h3>
            <p>
              Browsing this website sets no cookies. Its fonts are served from teachbraille.org, and nothing is loaded
              from other companies&apos; servers until you start checkout. The site keeps these items in your
              browser&apos;s local storage, and they stay on your device: <code>brailleGames_progress</code> (your
              lesson and game progress and settings, including your answer about anonymous activity),{' '}
              <code>brailleGames_hints</code> (which game hints you have seen), <code>teachbraille_practice_path</code>{' '}
              (which letter practice stops you have finished) and, only if you turned anonymous activity on,{' '}
              <code>brailleGames_visitorId</code> (the random ID described above, sent with the anonymous activity to
              our own server). Clearing your browser&apos;s site data removes them.
            </p>
            <p>
              When you enroll, checkout takes place on Stripe, which sets its own cookies there to process the payment
              securely and prevent fraud. These are strictly necessary for payment and are covered by Stripe&apos;s
              privacy policy, linked below.
            </p>
            <p>
              Because our visit counting does not follow you to other sites and sets no cookies, the site treats every
              visitor the same way whether or not your browser sends a Do Not Track signal. The anonymous course
              activity described above is off unless you turn it on in the welcome box.
            </p>

            <h3 id="app">TeachBraille iPhone and iPad App</h3>
            <p>
              The TeachBraille app collects no data. It has no accounts, no analytics, no advertising and no tracking,
              and it works fully offline. Your progress, streaks and settings are saved only on your device, and
              deleting the app deletes them. For help with the app, email{' '}
              <a href="mailto:iOS@teachbraille.org">iOS@teachbraille.org</a>.
            </p>

            <h3>Third-Party Services</h3>
            <ul>
              <li>
                <strong>Stripe</strong>: payment processing (
                <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">
                  Stripe Privacy Policy
                </a>
                )
              </li>
              <li>
                <strong>Resend</strong>: transactional email delivery
              </li>
              <li>
                <strong>Vercel</strong>: hosting
              </li>
            </ul>

            <h3>How We Use Your Data</h3>
            <p>
              Your email address is used for enrollment confirmation, course communication, and schedule updates. We
              will never sell or share your personal information with third parties for marketing purposes.
            </p>

            <h3>Contact</h3>
            <p>
              For privacy questions or data deletion requests, email{' '}
              <a href="mailto:Delaney@TeachBraille.org">Delaney@TeachBraille.org</a>.
            </p>
          </section>

          {/* Terms of Service */}
          <section id="terms" className="policy-section">
            <h2>Terms of Service</h2>

            <ul>
              <li>Course instruction is delivered remotely via video call.</li>
              <li>Enrolled spots are non-transferable to other individuals.</li>
              <li>The instructor may modify the course schedule with reasonable notice to enrolled students.</li>
              <li>
                All course materials, including lesson plans, handouts, and resources, are the intellectual property of
                the instructor and may not be redistributed.
              </li>
              <li>Students are expected to maintain a respectful learning environment during all sessions.</li>
            </ul>

            <p>
              Questions about these terms? Email <a href="mailto:Delaney@TeachBraille.org">Delaney@TeachBraille.org</a>.
            </p>
          </section>
        </div>
      </div>
      <Footer />
    </>
  );
}
