/* icons.js: small comic SVG icons (ink outline, flat fill) instead of emoji,
   so HUD glyphs match the game's art on every platform. */
const wrap = (body) =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#0b0f0c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const ICONS = {
  coin: wrap('<circle cx="12" cy="12" r="9" fill="#f2cc60"/><path d="M12 6.5v11M15 8.6c-.7-1-1.8-1.4-3-1.4-1.7 0-3 .9-3 2.2 0 3 6.2 1.6 6.2 4.4 0 1.3-1.4 2.2-3.2 2.2-1.3 0-2.5-.5-3.2-1.5" fill="none"/>'),
  shield: wrap('<path d="M12 3l7 2.6v6.2c0 4.4-3 7.4-7 9.2-4-1.8-7-4.8-7-9.2V5.6Z" fill="#5fed83"/><path d="M8.8 11.8l2.2 2.2 4.2-4.4" fill="none"/>'),
  lock: wrap('<rect x="5" y="10.5" width="14" height="9.5" rx="2.5" fill="#f2cc60"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none"/><circle cx="12" cy="15.2" r="1.8" fill="#0b0f0c" stroke="none"/>'),
  sun: wrap('<circle cx="12" cy="12" r="4.6" fill="#ffe934"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19" fill="none"/>'),
  moon: wrap('<path d="M19.5 15.5A8.5 8.5 0 1 1 8.5 4.5a7 7 0 0 0 11 11Z" fill="#8fd0ff"/>'),
  timer: wrap('<circle cx="12" cy="13.5" r="7.5" fill="#fff"/><path d="M12 9.5v4l2.8 1.8M9.5 2.8h5M12 2.8v3" fill="none"/>'),
  globe: wrap('<circle cx="12" cy="12" r="9" fill="#8fd0ff"/><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z" fill="none"/>'),
  home: wrap('<path d="M4 11.5L12 4l8 7.5" fill="none"/><path d="M6.5 9.8V20h11V9.8" fill="#55ee84"/><rect x="10" y="14.5" width="4" height="5.5" fill="#fff"/>'),
  trash: wrap('<path d="M4.5 6.5h15M9.5 6V3.8h5V6M6.5 6.5l1 13.7h9l1-13.7" fill="#ff7b72"/><path d="M10 10.5v6M14 10.5v6" fill="none"/>'),
  soundOn: wrap('<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5Z" fill="#55ee84"/><path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none"/>'),
  soundOff: wrap('<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5Z" fill="#c9d1d9"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none"/>'),
};
export { ICONS };
