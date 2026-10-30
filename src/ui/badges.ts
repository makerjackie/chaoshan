/** Badge emblems drawn in SVG: a lacquer-red medal with a gold rim, a cream glyph in the middle.
 * Unearned ones are the same medal in dark lacquer with only a dim outline of the glyph. */

const GLYPH: Record<string, string> = {
  shishen: '<path d="M5 12.5h14a7 7 0 0 1-14 0z"/><path d="M9.5 6.5c0 1.4 1.2 1.4 1.2 2.8M13.8 5.8c0 1.4 1.2 1.4 1.2 2.8"/>',
  jiaoji: '<circle cx="6.5" cy="9" r="1.9"/><circle cx="12" cy="8" r="2.1"/><circle cx="17.5" cy="9" r="1.9"/><path d="M3.5 17c0-3 1.4-4.5 3-4.5S9.5 14 9.5 17M8.7 18c0-3.4 1.4-5.2 3.3-5.2s3.3 1.8 3.3 5.2M14.5 17c0-3 1.4-4.5 3-4.5s3 1.5 3 4.5"/>',
  xingbian: '<path d="M12 20s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="10" r="2.2"/>',
  laocuo: '<path d="M3.8 11.5 12 5l8.2 6.5"/><path d="M6 10.5V19h12v-8.5"/><path d="M10 19v-5h4v5"/>',
  gongfucha: '<path d="M5 10h11v3.5a5.5 5.5 0 0 1-11 0z"/><path d="M16 11h1.6a2 2 0 0 1 0 4H16"/><path d="M8 5.5c0 1 1 1 1 2.2M12 5c0 1 1 1 1 2.4"/>',
  yinglaoye: '<path d="M9 5h6M8.5 7h7a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 14.5v-5A2.5 2.5 0 0 1 8.5 7z"/><path d="M12 17v3M6 12h12"/>',
  yeyou: '<path d="M17.5 14.5A7 7 0 0 1 9.5 6.5a7 7 0 1 0 8 8z"/><path d="M16.5 5v3M15 6.5h3"/>',
  piwei: '<path d="M4 7h16v10H4z"/><path d="M4 7.5l8 6 8-6"/><path d="M15.5 4c1.5 1 1.5 2 0 3"/>',
  yike: '<circle cx="12" cy="12.5" r="7.5"/><path d="M12 8v4.5l3 2"/><path d="M9.5 3.5h5"/>',
  chaoshanzi: '<path d="M12 4l2.3 5.2 5.6.5-4.2 3.8 1.3 5.5L12 16l-5 3 1.3-5.5L4.1 9.7l5.6-.5z"/>',
};

let uid = 0;
/** Returns a ready-to-insert SVG (unique gradient ids so many can sit on one page). */
export function BADGE_EMBLEM(id: string, earned: boolean): string {
  const n = ++uid;
  const rim = earned ? '#e6b64d' : '#6d5a3a';
  const fill = earned ? `url(#bf${n})` : '#2a1a14';
  const ink = earned ? '#fff1cf' : 'rgba(255,241,207,.28)';
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <defs><radialGradient id="bf${n}" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#e2563f"/><stop offset="1" stop-color="#8f2318"/></radialGradient></defs>
    <circle cx="24" cy="24" r="22" fill="${rim}"/>
    <circle cx="24" cy="24" r="19.5" fill="${fill}" stroke="${earned ? '#5a1810' : '#120a07'}" stroke-width="1"/>
    <circle cx="24" cy="24" r="16.5" fill="none" stroke="${rim}" stroke-width="1" stroke-dasharray="1.6 2.2" opacity=".9"/>
    <g transform="translate(11.5 11.5) scale(1.04)" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${GLYPH[id] ?? GLYPH.chaoshanzi}</g>
  </svg>`;
}
