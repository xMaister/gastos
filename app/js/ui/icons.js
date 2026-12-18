// Iconos de Lucide (ISC), copiados del prototipo. Trazo de 2 y color del texto.
const svg = (d, size = 24, extra = '') =>
  `<svg${size ? ` width="${size}" height="${size}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra} aria-hidden="true">${d}</svg>`;

export const ICONS = {
  rotate: svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', 20),
  repeat: svg('<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>', 13),
  calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 0),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>', 18),
  back: svg('<path d="m15 18-6-6 6-6"/>', 0),
  pencil: svg('<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>', 16),
  chevron: svg('<path d="m9 18 6-6-6-6"/>', 16),
};
