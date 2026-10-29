/** Teochew phrase chips. Story lines may open with 〔潮汕话·peng'im〕 (see
 * src/chapter/script.ts): the UI shows the Teochew characters large with their
 * romanization (tone digits as superscripts), and the rest of the line as the
 * meaning. Every chip shown is reported once to `onWord` (the handbook's word list). */

import { hasWordRecording, playWord, WORD_RECORDINGS } from '../audio/words';

export interface TeochewWord { han: string; rom: string }

const CHIP = /〔([^·〕]+)·([^〕]+)〕/;
const seen = new Set<string>();
let listener: ((word: TeochewWord) => void) | null = null;

export function onTeochewWord(run: (word: TeochewWord) => void): void { listener = run; }

/** Split a line into its chip (if any) and the remaining text. */
export function splitTeochew(text: string): { word: TeochewWord | null; rest: string } {
  const m = CHIP.exec(text);
  if (!m) return { word: null, rest: text };
  return { word: { han: m[1], rom: m[2].trim() }, rest: (text.slice(0, m.index) + text.slice(m.index + m[0].length)).trim() };
}

/** Plain text with chips folded in as "食茶 (ziah8 dê5)": notices, captions, the letter. */
export function plainTeochew(text: string): string {
  return text.replace(new RegExp(CHIP.source, 'g'), (_, han: string) => han);
}

/** A chip element: big characters, romanization underneath with tone digits raised. */
export function chipElement(word: TeochewWord, className = 'teo-chip'): HTMLElement {
  const chip = document.createElement('span');
  chip.className = className;
  const han = document.createElement('b');
  han.textContent = word.han;
  const rom = document.createElement('small');
  for (const part of word.rom.split(/(\d)/)) {
    if (!part) continue;
    if (/^\d$/.test(part)) { const sup = document.createElement('sup'); sup.textContent = part; rom.append(sup); }
    else rom.append(part);
  }
  chip.append(han, rom);
  // a native speaker's recording of the word, when there is one: tap the chip to hear it
  if (hasWordRecording(word.han)) {
    chip.classList.add('teo-audible');
    const said = WORD_RECORDINGS[word.han].said;
    chip.title = said ? `▶ ${said}` : '▶';
    chip.setAttribute('role', 'button');
    chip.tabIndex = 0;
    const play = (event: Event) => { event.stopPropagation(); event.preventDefault(); playWord(word.han); };
    chip.addEventListener('click', play);
    chip.addEventListener('keydown', event => { if (event.key === 'Enter') play(event); });
    const icon = document.createElement('i');
    icon.className = 'teo-play';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '♪';
    chip.append(icon);
  }
  if (!seen.has(word.han)) { seen.add(word.han); listener?.(word); }
  return chip;
}
