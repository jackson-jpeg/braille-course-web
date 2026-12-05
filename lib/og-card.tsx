/**
 * The site's share card (1200x630, navy, the gold "teach" cells from lib/site-chrome-braille), used by the home page
 * and by each game page with its own title (next five 4/5, 2026-12-05).
 */
import { ImageResponse } from 'next/og';
import { type DotSlot, ogImageCells } from '@/lib/site-chrome-braille';

export const OG_SIZE = { width: 1200, height: 630 };

const NAVY = '#1B2A4A';
const GOLD = '#D4A853';
const CREAM = '#FDF8F0';
const DOT_SIZE = 20;
const DOT_GAP = 10;
const CELL_GAP = 32;

/** One braille cell as two flex columns (left and right column, from dotPosition), from lib/site-chrome-braille. */
function OgCell({ columns }: { columns: [DotSlot[], DotSlot[]] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row', gap: DOT_GAP }}>
      {columns.map((col, ci) => (
        <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: DOT_GAP }}>
          {col.map(({ dot, raised }) => (
            <div
              key={dot}
              style={{
                width: DOT_SIZE,
                height: DOT_SIZE,
                borderRadius: '50%',
                backgroundColor: raised ? GOLD : 'rgba(253,248,240,0.15)',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export async function renderOgCard({ title, subtitle }: { title: string; subtitle: string }) {
  const size = OG_SIZE;
  // The font ships with the site (app/fonts, OFL): the Google Fonts URL used before returned an HTML 404 page,
  // so every share card rendered as an empty PNG (found 2026-12-05). Satori reads TTF, not woff2.
  const fontData = await fetch(new URL('../app/fonts/dm-serif-display-regular.ttf', import.meta.url)).then((res) =>
    res.arrayBuffer(),
  );

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NAVY,
        padding: '60px',
      }}
    >
      {/* Braille cells spelling "teach" (uncontracted, lowercase: no capital indicators) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          gap: CELL_GAP,
          marginBottom: 48,
        }}
      >
        {ogImageCells().map(({ columns }, i) => (
          <OgCell key={i} columns={columns} />
        ))}
      </div>

      {/* Title */}
      <div
        style={{
          fontFamily: '"DM Serif Display"',
          fontSize: 64,
          color: GOLD,
          marginBottom: 24,
        }}
      >
        {title}
      </div>

      {/* Divider */}
      <div
        style={{
          width: 120,
          height: 2,
          backgroundColor: GOLD,
          marginBottom: 24,
        }}
      />

      {/* Subtitle */}
      <div
        style={{
          fontSize: 28,
          color: CREAM,
          fontFamily: 'sans-serif',
        }}
      >
        {subtitle}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'DM Serif Display',
          data: fontData,
          style: 'normal',
          weight: 400,
        },
      ],
    },
  );
}
