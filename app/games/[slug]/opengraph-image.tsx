import { gameById } from '@/lib/games/catalog';
import { OG_SIZE, renderOgCard } from '@/lib/og-card';

/** Each game's share card: its name over the site card, so a shared /games/<id> link previews as that game. */
export const runtime = 'edge';

export const alt = 'A free braille practice game on TeachBraille.org';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function GameOGImage({ params }: { params: Promise<{ slug: string }> }) {
  const game = gameById((await params).slug);
  return renderOgCard({
    title: game ? game.name : 'Braille Games',
    subtitle: 'A free braille practice game on TeachBraille.org',
  });
}
