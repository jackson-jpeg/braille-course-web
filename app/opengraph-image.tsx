import { OG_SIZE, renderOgCard } from '@/lib/og-card';

export const runtime = 'edge';

export const alt = 'TeachBraille.org | Delaney Costello, Teacher of the Visually Impaired';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function OGImage() {
  return renderOgCard({ title: 'TeachBraille.org', subtitle: 'Delaney Costello, Teacher of the Visually Impaired' });
}
