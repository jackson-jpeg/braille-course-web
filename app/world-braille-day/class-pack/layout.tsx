import type { ReactNode } from 'react';
import Footer from '@/components/Footer';

/*
 * Every class pack page keeps the site footer (Privacy and the rest) on screen. On paper the footer is hidden by the
 * pack's print styles (app/globals.css, `body:has(.cp-page) .footer`), so the printed sheets stay clean.
 */
export default function ClassPackLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
