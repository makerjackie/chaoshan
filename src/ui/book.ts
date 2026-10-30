import { BADGE_EMBLEM } from './badges';
import { book } from '../chapter/collection';

/** The cards of the collection book: a grid, and a detail panel for the tapped card. */
export interface BookItem {
  id: string;
  name: string;
  image: string;
  got: boolean;
  memory: string;
  hint: string;
  isNew: boolean;
  /** Spoken Teochew name played when a collected card is tapped (foods). */
  audible?: boolean;
}
export interface BookBadge {
  id: string;
  name: string;
  how: string;
  got: boolean;
  hidden: boolean;
  isNew: boolean;
}

function line(text: string): HTMLElement[] {
  return text.split('\n').map(part => { const p = document.createElement('p'); p.textContent = part; return p; });
}

export function renderCards(items: BookItem[], selected: string | null, onPick: (id: string) => void, kind: 'food' | 'thing'): DocumentFragment {
  const out = document.createDocumentFragment();
  const chosen = items.find(item => item.id === selected) ?? null;

  const detail = document.createElement('article');
  detail.className = `book-detail ${chosen ? (chosen.got ? 'got' : 'locked') : 'empty'}`;
  if (chosen) {
    const img = document.createElement('img');
    img.src = chosen.image; img.alt = chosen.got ? chosen.name : '？';
    const body = document.createElement('div');
    body.className = 'book-detail-body';
    const title = document.createElement('h4');
    title.textContent = chosen.got ? chosen.name : '？';
    body.append(title);
    if (chosen.got) body.append(...line(chosen.memory));
    else {
      const hint = document.createElement('p');
      hint.className = 'book-hint';
      const label = document.createElement('b');
      label.textContent = `${book('hintLabel')} · `;
      hint.append(label, chosen.hint);
      body.append(hint);
    }
    detail.append(img, body);
  } else {
    detail.textContent = book('pickTip');
  }

  const grid = document.createElement('div');
  grid.className = `food-grid book-grid book-${kind}s`;
  for (const item of items) {
    const card = document.createElement('figure');
    card.className = `food-card book-card${item.got ? ' tasted' : ''}${item.id === selected ? ' picked' : ''}${item.isNew ? ' is-new' : ''}`;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    const img = document.createElement('img');
    img.src = item.image; img.alt = item.got ? item.name : '？'; img.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = item.got ? item.name : '？';
    card.append(img, caption);
    if (item.isNew) { const mark = document.createElement('span'); mark.className = 'new-mark'; mark.textContent = book('newMark'); card.append(mark); }
    card.addEventListener('click', () => onPick(item.id));
    card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPick(item.id); } });
    grid.append(card);
  }
  out.append(detail, grid);
  return out;
}

export function renderBadges(badges: BookBadge[], selected: string | null, onPick: (id: string) => void): DocumentFragment {
  const out = document.createDocumentFragment();
  const chosen = badges.find(item => item.id === selected) ?? null;
  const detail = document.createElement('article');
  detail.className = `book-detail badge-detail ${chosen ? (chosen.got ? 'got' : 'locked') : 'empty'}`;
  if (chosen) {
    const emblem = document.createElement('span');
    emblem.className = 'badge-big';
    emblem.innerHTML = BADGE_EMBLEM(chosen.id, chosen.got);
    const body = document.createElement('div');
    body.className = 'book-detail-body';
    const title = document.createElement('h4');
    title.textContent = chosen.hidden && !chosen.got ? book('secretName') : chosen.name;
    const how = document.createElement('p');
    how.textContent = chosen.how;
    body.append(title, how);
    detail.append(emblem, body);
  } else detail.textContent = book('pickTip');

  const grid = document.createElement('div');
  grid.className = 'badge-grid';
  for (const badge of badges) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `badge-cell${badge.got ? ' got' : ''}${badge.id === selected ? ' picked' : ''}${badge.isNew ? ' is-new' : ''}`;
    const emblem = document.createElement('span');
    emblem.className = 'badge-emblem';
    emblem.innerHTML = BADGE_EMBLEM(badge.id, badge.got);
    const name = document.createElement('span');
    name.className = 'badge-name';
    name.textContent = badge.hidden && !badge.got ? book('secretName') : badge.name;
    cell.append(emblem, name);
    if (badge.isNew) { const mark = document.createElement('span'); mark.className = 'new-mark'; mark.textContent = book('newMark'); cell.append(mark); }
    cell.addEventListener('click', () => onPick(badge.id));
    grid.append(cell);
  }
  out.append(detail, grid);
  return out;
}
