'use client';

export default function PrintPageButton({ children }: { children: string }) {
  return (
    <button type="button" className="wbd-print-btn" onClick={() => window.print()}>
      {children}
    </button>
  );
}
