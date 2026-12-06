/**
 * The design's icons: 24 × 24 outline paths (stroke, round caps and joins), copied from the `.dc.html`
 * screens. `mirror` marks the directional ones the Typography board flips in right-to-left layouts
 * (arrows, chevrons, back, lists); check marks, the clock, search, media controls and digits stay as they are.
 * `strokeWidth` is the design's default for that icon; callers may override it.
 */
export type IconSpec = { d: string; mirror?: true; strokeWidth?: number };

export const ICONS = {
  // Navigation (TabBar.dc.html, Rail.dc.html)
  home: { d: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  books: {
    d: 'M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20',
  },
  tests: { d: 'M9 3h6v3H9zM15 4.5h3v16.5H6V4.5h3M9 13l2 2 4-4' },
  resources: { d: 'M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5' },
  profile: { d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6' },

  // Direction (mirrored in RTL)
  back: { d: 'M15 18l-6-6 6-6', mirror: true, strokeWidth: 2 },
  'chevron-end': { d: 'M9 6l6 6-6 6', mirror: true, strokeWidth: 2 },
  'arrow-end': { d: 'M5 12h14M13 6l6 6-6 6', mirror: true, strokeWidth: 2 },
  list: { d: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01', mirror: true },
  undo: { d: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', mirror: true },
  exit: { d: 'M10 17l5-5-5-5M15 12H3M21 4v16', mirror: true },

  // Actions and objects
  'chevron-down': { d: 'M6 9l6 6 6-6', strokeWidth: 2 },
  'arrow-up': { d: 'M12 19V5M6 11l6-6 6 6', strokeWidth: 2.4 },
  'arrow-up-right': { d: 'M7 17L17 7M9 7h8v8', strokeWidth: 2 },
  close: { d: 'M6 6l12 12M18 6L6 18', strokeWidth: 2 },
  check: { d: 'M5 12.5l4.5 4.5L19 7', strokeWidth: 2.2 },
  plus: { d: 'M12 5v14M5 12h14', strokeWidth: 2 },
  minus: { d: 'M5 12h14', strokeWidth: 2 },
  more: { d: 'M5 12h.01M12 12h.01M19 12h.01', strokeWidth: 2.2 },
  search: { d: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4' },
  crown: { d: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z' },
  lock: { d: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', strokeWidth: 2.2 },
  warn: { d: 'M12 4l9 16H3zM12 10v4M12 17h.01' },
  info: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01' },
  flame: { d: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z' },
  target: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' },
  goal: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01' },
  clock: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2' },
  timer: { d: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 1.5M10 2h4' },
  bookmark: { d: 'M6 3h12v18l-6-4-6 4z' },
  note: { d: 'M4 5h16v11H9l-5 4z' },
  /** Not in the design: an outline bin in the same style (delete a highlight). */
  trash: { d: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5' },
  message: { d: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5' },
  copy: { d: 'M9 9h11v11H9zM5 15V4h11', strokeWidth: 2 },
  'open-book': {
    d: 'M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z',
  },
  'book-closed': { d: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5' },
  project: {
    d: 'M3 5.5c2.5-1 5.5-1 9 1 3.5-2 6.5-2 9-1V19c-2.5-1-5.5-1-9 1-3.5-2-6.5-2-9-1zM12 6.5V20',
  },
  layers: { d: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5' },
  flag: { d: 'M5 21V4h11l-1.5 4L16 12H5' },
  report: { d: 'M5 21V4M5 4h11l-2 4 2 4H5' },
  sliders: { d: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4' },
  type: { d: 'M4 7V5h16v2M9 19h6M12 5v14' },
  globe: {
    d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  },
  volume: { d: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12' },
  bell: { d: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4' },
  moon: { d: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z' },
  download: { d: 'M12 4v11M7 10l5 5 5-5M5 20h14' },
  refresh: { d: 'M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4' },
  mail: { d: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  instagram: {
    d: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01',
  },
  play: { d: 'M7 4.5v15l13-7.5z' },
  pause: { d: 'M8 5v14M16 5v14' },
  star: { d: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z' },
  calculator: {
    d: 'M6 3h12v18H6zM9 7h6M9 11h.01M12 11h.01M15 11h.01M9 14h.01M12 14h.01M15 14h.01M9 17h.01M12 17h3',
  },
  bulb: {
    d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  },
  eye: { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },

  // Fiqh chapters and exercises (Q-Boblar.dc.html, Q-Mashqlar.dc.html, Q-Karta.dc.html)
  'chapter-test': { d: 'M9 4h6v3H9zM7 5.5H5V21h14V5.5h-2M9 13l2 2 4-4' },
  exercises: { d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7' },
  table: { d: 'M4 4h16v16H4zM4 10h16M10 4v16' },
  link: {
    d: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5',
  },
  folder: { d: 'M3 7h7l2 2h9v10H3zM3 7V5h6' },
  bolt: { d: 'M13 3L5 14h6l-1 7 8-11h-6z' },
  cards: { d: 'M8 3h11a1 1 0 0 1 1 1v13M4 7h11a1 1 0 0 1 1 1v12H5a1 1 0 0 1-1-1z' },
  trophy: {
    d: 'M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z',
  },
  flip: { d: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4' },
  shuffle: {
    d: 'M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 2.7-1.4 3.7-3M14 9.5C15 8 16 7 17 7h3M18 4l3 3-3 3M18 14l3 3-3 3',
  },

  // Resources (Resources.dc.html)
  dictionary: { d: 'M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c-1 4-4 7-7 8M13 21l4-9 4 9M14.5 18h5' },
  'card-stack': { d: 'M7 4h11a2 2 0 0 1 2 2v11M4 8h11v12H4z' },
  summary: { d: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5' },
} as const satisfies Record<string, IconSpec>;

export type IconName = keyof typeof ICONS;
