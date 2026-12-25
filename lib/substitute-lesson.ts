/**
 * The class pack's substitute lesson (/world-braille-day/class-pack/substitute): thirty minutes on World
 * Braille Day that a teacher with ten minutes' notice and no braille knowledge can give (the lead's brief,
 * 2026-12-25). Two pages in large print, the same look as the rest of the pack.
 *
 * Every answer to a child's question is a paraphrase of what blind people, or organisations of and for
 * blind people, have written themselves, with the page it came from in SOURCES (all read 2026-12-25; the
 * supporting sentences are quoted in docs/accuracy/2026-12-25-substitute-lesson-sources.md). No answer
 * goes further than its source says.
 *
 * The lesson needs no braille of its own: the children copy the dots from the class sheet, which is
 * already drawn from lib/braille like every other cell on the site.
 */

export type SourceId =
  | 'rnib-guide'
  | 'rnib-workbook'
  | 'rnib-hello'
  | 'afb-writing'
  | 'afb-braille'
  | 'afb-screen-readers'
  | 'aph-pe'
  | 'aph-games'
  | 'guide-dogs'
  | 'silverman'
  | 'johnson'
  | 'musee';

export interface Source {
  id: SourceId;
  /** Who wrote or published it, as a teacher would name it. */
  who: string;
  title: string;
  url: string;
  /** The page's own date, when it shows one. */
  dated?: string;
}

export const DATE_READ = 'December 25, 2026';

export const SOURCES: Readonly<Record<SourceId, Source>> = {
  'rnib-guide': {
    id: 'rnib-guide',
    who: 'RNIB',
    title: 'Teachers’ guide for young pupils on blindness',
    url: 'https://media.rnib.org.uk/documents/ks1_lb_blind_teachersguide.doc',
  },
  'rnib-workbook': {
    id: 'rnib-workbook',
    who: 'RNIB',
    title: 'Understanding Sight Loss',
    url: 'https://media.rnib.org.uk/documents/Understanding_Sight_Loss_Workbook.pdf',
    dated: 'November 2017',
  },
  'rnib-hello': {
    id: 'rnib-hello',
    who: 'RNIB',
    title: 'A simple hello works best: blind people share advice on offering assistance',
    url: 'https://www.rnib.org.uk/news/a-simple-hello-works-best-blind-people-share-advice-on-offering-assistance/',
    dated: 'May 7, 2024',
  },
  'afb-writing': {
    id: 'afb-writing',
    who: 'American Foundation for the Blind',
    title: 'Reporter resources: writing about blindness and vision loss',
    url: 'https://www.afb.org/news-publications/press-room/reporter-resources-writing-about-blindness-vision-loss',
  },
  'afb-braille': {
    id: 'afb-braille',
    who: 'American Foundation for the Blind',
    title: 'What is braille?',
    url: 'https://afb.org/blindness-and-low-vision/braille/what-braille',
  },
  'afb-screen-readers': {
    id: 'afb-screen-readers',
    who: 'Syed Hassan, a blind software developer, for the American Foundation for the Blind',
    title: 'An introduction to screen readers',
    url: 'https://afb.org/blog/entry/intro-screen-readers',
    dated: 'February 15, 2023',
  },
  'aph-pe': {
    id: 'aph-pe',
    who: 'American Printing House for the Blind, ConnectCenter',
    title: 'Physical education and sports',
    url: 'https://aphconnectcenter.org/familyconnect/education/ecc/recreation-and-leisure/physical-education-and-sports/',
  },
  'aph-games': {
    id: 'aph-games',
    who: 'Lauren Lieberman and Jim Cowart, for the American Printing House for the Blind',
    title: 'Games for People with Sensory Impairments',
    url: 'https://sites.aph.org/files/manuals/games-people-sensory-impairments-HTML/',
    dated: '2011',
  },
  'guide-dogs': {
    id: 'guide-dogs',
    who: 'Guide Dogs (UK)',
    title: 'This International Guide Dog Day, leave guide dogs alone',
    url: 'https://www.guidedogs.org.uk/blog/this-international-guide-dog-day-leave-guide-dogs-alone',
    dated: 'April 25, 2023',
  },
  silverman: {
    id: 'silverman',
    who: 'University of Colorado Boulder, on a study by Arielle Silverman, who is blind',
    title: 'Blindness simulations may hurt more than help',
    url: 'https://www.colorado.edu/asmagazine-archive/node/1677',
    dated: 'January 15, 2015',
  },
  johnson: {
    id: 'johnson',
    who: 'Larry P. Johnson, a blind writer, for the American Council of the Blind',
    title: 'Repeated interaction is the best way to understand the disabled',
    url: 'https://www.acb.org/content/repeated-interaction-best-way-understand-disabled-larry-p-johnson',
    dated: 'April 29, 2013',
  },
  musee: {
    id: 'musee',
    who: 'Musée Louis Braille',
    title: 'Biography of Louis Braille',
    url: 'https://museelouisbraille.com/en/biographie',
  },
};

export const SUB_INTRO =
  'Thirty minutes for January 4. You need no braille: read the lines after “Say” out loud. Give each child a class sheet from this pack, paper and a pencil.';

export interface SubStep {
  minutes: string;
  title: string;
  say: string[];
  /** What the children do, or a note for the teacher. */
  do: string[];
}

export const SUB_STEPS: readonly SubStep[] = [
  {
    minutes: '0 to 4 minutes',
    title: 'Whose birthday?',
    say: [
      'Today is the birthday of Louis Braille, born January 4, 1809, in France. An accident when he was 3 left him blind. At about 15, he made a way to read with raised dots: braille.',
    ],
    do: [],
  },
  {
    minutes: '4 to 8 minutes',
    title: 'Six dots',
    say: [
      'Braille is raised dots you read with your fingers. Each letter fits in six dots, two across and three down. Find your first letter on your sheet.',
    ],
    do: ['Only if it was arranged: the braille reader reads the first line aloud.'],
  },
  {
    minutes: '8 to 18 minutes',
    title: 'Write your name',
    say: ['Draw six circles, two across and three down. Fill in the ones for your first letter. Then do more.'],
    do: [
      'Draw one big cell on the board first. A braille writer uses their own braillewriter or slate: do not correct it. No tools? Six bottle caps.',
    ],
  },
  {
    minutes: '18 to 26 minutes',
    title: 'Your questions',
    say: ['What would you like to know?'],
    do: ['If you do not know, say so. If nobody asks, read one below.'],
  },
  {
    minutes: '26 to 30 minutes',
    title: 'Happy birthday, Louis',
    say: [
      'Who will read us their name? When you say hi to someone who is blind, say your name too. Happy birthday, Louis!',
    ],
    do: [],
  },
];

export interface Answer {
  question: string;
  answer: string;
  sources: SourceId[];
}

export const ANSWERS: readonly Answer[] = [
  {
    question: '“Can blind people see anything?”',
    answer: 'Lots of blind people see a little, like light and dark. Some see nothing.',
    sources: ['rnib-guide', 'rnib-workbook'],
  },
  {
    question: '“How do blind kids play tag?”',
    answer: 'It can carry a bell so everyone hears where It is, or you run with a friend who can see.',
    sources: ['aph-games', 'aph-pe'],
  },
  {
    question: '“Is Louis Braille still alive?”',
    answer: 'No, he was born more than 200 years ago.',
    sources: ['musee'],
  },
  {
    question: '“How do blind people use phones?”',
    answer: 'The phone reads the screen aloud, or sends the words to a machine whose dots pop up.',
    sources: ['afb-screen-readers'],
  },
  {
    question: '“Is it rude to say see you later?”',
    answer: 'No. And blind is a good word.',
    sources: ['afb-writing', 'rnib-workbook'],
  },
  {
    question: '“Can I pet a guide dog?”',
    answer: 'Not while it works: it is busy helping its owner get around.',
    sources: ['guide-dogs'],
  },
  {
    question: '“What is the white cane for?”',
    answer: 'Finding steps and things in the way. Do not touch it.',
    sources: ['rnib-guide'],
  },
  {
    question: '“How can I help?”',
    answer: 'Say your name and ask, “Would you like a hand?” “No thanks” is a fine answer.',
    sources: ['rnib-workbook', 'rnib-hello'],
  },
];

export interface Never {
  rule: string;
  why: string;
  sources: SourceId[];
}

export const NEVER: readonly Never[] = [
  {
    rule: 'No blindfold games or eyes-closed walks.',
    why: 'In a study, college students who wore blindfolds came away thinking blind people could do less. Larry P. Johnson, who is blind, says such games teach the barriers, not the skills.',
    sources: ['silverman', 'johnson'],
  },
  {
    rule: 'Never move a child’s cane, braillewriter or things, steer them by the arm, or leave them out.',
    why: '',
    sources: [],
  },
];

/** The one thing a blind child in the class is the expert on, if they want to be. */
export const EXPERT = {
  heading: 'If a child reads braille',
  lines: [
    'They are the expert on reading braille, if they want to be. Their own teacher arranges this ahead, not you: if a note says they would like to, at minute 6 ask them by name to read the first line. If nothing was arranged, do not ask; if they offer, say yes.',
    'Never guess who reads braille or ask about a child’s eyes. If a classmate asks them, say “That one is for me.”',
  ],
};

/** The printed sources line: the links themselves are on the page. */
export const PRINTED_SOURCES =
  'RNIB, American Foundation for the Blind, American Printing House for the Blind, Guide Dogs UK, University of Colorado, Larry P. Johnson and the Musée Louis Braille. Links: teachbraille.org/world-braille-day/class-pack/substitute';
