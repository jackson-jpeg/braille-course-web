import type { Metadata } from 'next';
import localFont from 'next/font/local';
import SiteAnalytics from '@/components/SiteAnalytics';
import NavBar from '@/components/NavBar';
import ScrollRevealInit from '@/components/ScrollRevealInit';
import './globals.css';

// Self-hosted (2026-11-27): next/font/google failed builds when Google served Caveat
// as extensionless links. Latin subsets from Google Fonts, SIL OFL 1.1 (see app/fonts/README.md).
const outfit = localFont({
  src: './fonts/outfit-latin.woff2',
  weight: '300 700',
  style: 'normal',
  variable: '--font-body',
  display: 'swap',
});

const dmSerif = localFont({
  src: [
    { path: './fonts/dm-serif-display-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/dm-serif-display-italic-latin.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-heading',
  adjustFontFallback: 'Times New Roman',
  display: 'swap',
});

const caveat = localFont({
  src: './fonts/caveat-latin.woff2',
  weight: '500 600',
  style: 'normal',
  variable: '--font-accent',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://teachbraille.org'),
  title: {
    default: 'Teach Braille: Free Practice, Courses & TVI Services | TeachBraille.org',
    template: '%s | TeachBraille.org',
  },
  description:
    'Teach and learn braille with free interactive practice games, a beginner-friendly guide, summer courses, and 1-on-1 instruction from Delaney Costello, a certified Teacher of the Visually Impaired.',
  keywords: [
    'teach braille',
    'learn braille',
    'braille instruction',
    'braille practice',
    'braille course',
    'braille alphabet',
    'braille games',
    'teacher of the visually impaired',
    'TVI services',
    'braille for parents',
    'braille for beginners',
    'UEB braille',
  ],
  openGraph: {
    title: 'Teach Braille: Free Practice, Courses & TVI Services | TeachBraille.org',
    description:
      'Learn braille with free interactive games, a step-by-step introduction, summer courses, and personalized TVI instruction from Delaney Costello.',
    type: 'website',
    url: 'https://teachbraille.org',
    siteName: 'TeachBraille.org',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Teach Braille: Free Practice, Courses & TVI Services | TeachBraille.org',
    description:
      'Learn braille with free interactive games, a step-by-step introduction, summer courses, and personalized TVI instruction from Delaney Costello.',
  },
  alternates: {
    canonical: 'https://teachbraille.org',
  },
  // Smart App Banner in Safari on iPhone and iPad: the free Teach Braille app (App Store id 6833681749).
  itunes: { appId: '6833681749' },
  robots: { index: true, follow: true },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'TeachBraille.org',
      url: 'https://teachbraille.org',
      description:
        'Teach and learn braille with free interactive practice, online courses, and personalized TVI instruction.',
    },
    {
      '@type': 'Person',
      name: 'Delaney Costello',
      jobTitle: 'Teacher of the Visually Impaired',
      url: 'https://teachbraille.org',
      email: 'Delaney@TeachBraille.org',
      description:
        'Teacher of the Visually Impaired with 9 years of experience offering braille instruction, assistive technology, compensatory skills, and educational team consultation.',
      knowsAbout: [
        'Braille',
        'Unified English Braille',
        'Assistive Technology',
        'Visual Impairment Education',
        'Compensatory Skills',
      ],
      sameAs: [],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${dmSerif.variable} ${caveat.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <div className="braille-bg" aria-hidden="true"></div>
        <NavBar />
        <ScrollRevealInit />
        <main id="main-content">{children}</main>
        <SiteAnalytics />
      </body>
    </html>
  );
}
