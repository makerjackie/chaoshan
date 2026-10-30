/** One small monoline icon per district for the overview's place list. Unknown (new) places get the pin. */
const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const PIN = svg('<path d="M12 20.5s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="10.5" r="2"/>');
const ICON: Record<string, string> = {
  laocuo: svg('<path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10.5 19.5v-5h3v5"/>'),
  citang: svg('<path d="M3 9.5 12 5l9 4.5"/><path d="M5 10v9h14v-9"/><path d="M9 19v-6h6v6M12 5V3"/>'),
  qilou: svg('<path d="M3.5 7h17v3h-17z"/><path d="M5.5 10v9.5M10 10v9.5M14 10v9.5M18.5 10v9.5"/><path d="M3.5 19.5h17"/>'),
  temple: svg('<path d="M2.8 9c3-.3 5.5-1.8 9.2-4.5C15.700 7.200 18.200 8.700 21.200 9"/><path d="M5.5 10.5V19h13v-8.5"/><path d="M10 19v-4.5h4V19"/>'),
  pagoda: svg('<path d="M12 3v2M8.5 8 12 5l3.500 3zM7 12.500 12 8.500l5 4zM5.500 17.500 12 12.500l6.500 5z"/><path d="M8 17.500V20h8v-2.500"/>'),
  hanjiang: svg('<path d="M3 11h18M5 11v6M19 11v6"/><path d="M3 18.500c2-1.500 3-1.500 4.500 0s3 1.500 4.500 0 3-1.500 4.500 0 3 1.500 4.500 0"/>'),
  harbor: svg('<path d="M4.500 15h15l-2 4h-11z"/><path d="M12 15V4.500l5 8.500M12 8l-4 5"/>'),
  teahill: svg('<path d="M3 19.500 9 9l3.500 6L15 11l6 8.500z"/><path d="M16.500 5.500c1.500 0 2.500.9 2.500 2.200-1.400 0-2.500-.9-2.500-2.200z"/>'),
  fanke: svg('<path d="M4.500 20V9.500L12 4l7.500 5.500V20"/><path d="M4.500 20h15M8.500 12.500h2M13.500 12.500h2M10.500 20v-4h3v4"/>'),
  paifang: svg('<path d="M4 9h16M5.500 6.500h13M7 9v11M17 9v11M12 9v3"/><path d="M4 20h16"/>'),
  village: svg('<path d="M3 12.500 7 9l4 3.500M5 12v6.500h4V12"/><path d="M12 14l4.500-3.800 4 3.800M14 13.500V19h5.500v-5.500"/>'),
  caishichang: svg('<path d="M4 10h16l-1.6 9.5H5.6z"/><path d="M8.5 10 10.5 5M15.5 10l-2-5"/><path d="M9 14v2.5M12 14v2.5M15 14v2.5"/>'),
  fields: svg('<path d="M3.500 8c2.500-1.200 4-1.200 6.500 0s4 1.200 6.500 0M3.500 13c2.500-1.200 4-1.200 6.500 0s4 1.200 6.500 0M3.500 18c2.500-1.200 4-1.200 6.500 0s4 1.200 6.500 0"/>'),
};
export const placeIcon = (id: string): string => ICON[id] ?? PIN;
