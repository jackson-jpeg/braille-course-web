'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { gameById } from '@/lib/games/catalog';

/** Old links like /games#hangman (every game used to be one long page) open the game's own page. */
export default function GamesHashForward() {
  const router = useRouter();
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id && gameById(id)) router.replace(`/games/${id}`);
  }, [router]);
  return null;
}
