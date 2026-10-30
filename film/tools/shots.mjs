/**
 * The promo's shots, in film order. Each: id, dur (seconds, a little longer than the cut so the
 * edit can trim), save (film/saves/<name>.json), hide ('clean' | 'play' | 'ui'), setup (real-time
 * steps after the start button), actions (at seconds of virtual time), cam (a function of t, dur
 * evaluated in the page every frame: a cinematic camera; the follow camera is switched off).
 * Debug helpers: window.__debug in src/main.ts (DEV only).
 */

/** Tracking camera relative to the player: ahead (+) / behind (−), up, to the side. Looks at the chest. */
const track = (ahead, up, side, lookUp = 0.75, lookAhead = 0) => `(t, dur) => {
  const d = __debug, P = d.player, cam = d.camera;
  d.follow.update = () => {};
  const n = P.renderNormal ?? P.normal, f = P.renderForward ?? P.forward;
  const s = f.clone().cross(n).normalize();
  const a = ${ahead}, u = ${up}, sd = ${side};
  const base = (P.renderPosition ?? P.position);
  cam.position.copy(base).addScaledVector(f, typeof a === 'number' ? a : a(t, dur)).addScaledVector(n, typeof u === 'number' ? u : u(t, dur)).addScaledVector(s, typeof sd === 'number' ? sd : sd(t, dur));
  cam.up.copy(n);
  cam.lookAt(base.clone().addScaledVector(n, ${lookUp}).addScaledVector(f, ${lookAhead}));
  cam.updateMatrixWorld();
}`

/** A camera around a fixed anchor spot: distance, height and bearing (radians) as functions of t. */
const around = (spot, dist, height, bearing, lookUp = 0.8) => `(t, dur) => {
  const d = __debug, cam = d.camera, a = d.world.anchors.spots['${spot}'];
  d.follow.update = () => {};
  const n = a.normal, f = a.forward, s = f.clone().cross(n).normalize();
  const D = (${dist})(t, dur), Hh = (${height})(t, dur), B = (${bearing})(t, dur);
  cam.position.copy(a.position).addScaledVector(f, Math.cos(B) * D).addScaledVector(s, Math.sin(B) * D).addScaledVector(n, Hh);
  cam.up.copy(n);
  cam.lookAt(a.position.clone().addScaledVector(n, ${lookUp}));
  cam.updateMatrixWorld();
}`

const lerp = (a, b) => `(t, dur) => ${a} + (${b} - ${a}) * (t / dur)`
const smooth = (a, b) => `(t, dur) => { const k = Math.min(1, t / dur), e = k * k * (3 - 2 * k); return ${a} + (${b} - ${a}) * e; }`

/** Keep the game's own follow camera (it never goes through walls) but swing it: `dx` per half-frame in
 * orbit pixels (0.0045 rad each), so the view turns slowly and never recentres behind the player. */
const swing = (dx) => `(t, dur) => __debug.orbit(${dx}, 0)`

export const SHOTS = [
  // 1 · the hook: the troupe with painted faces at the arcade-street station at night, lanterns, fireworks
  {
    id: 'hook', dur: 5.4, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.93)', wait: 2500 }, { eval: '__debug.goto("st_qilou", 0.6)', wait: 3000 }, { eval: '__debug.orbit(690, -70)', wait: 2500 }],
    actions: [{ at: 0.1, eval: '__debug.fireworks(4)' }, { at: 1.6, eval: '__debug.fireworks(4)' }, { at: 3.3, eval: '__debug.fireworks(5)' }],
    cam: swing(0.5),
  },
  // 2 · the little planet, turning in the overview
  {
    id: 'planet', dur: 5.6, save: 'promo', hide: 'clean',
    css: '.overview-places, .overview-strip, .overview-tags, .overview-hint { display: none !important; }',
    setup: [{ eval: '__debug.day(0.3)', wait: 1500 }, { tap: 'm', wait: 3500 }, { mouse: [960, 540] }],
    actions: [{ at: 0, mousedown: true }, ...Array.from({ length: 56 }, (_, i) => ({ at: 0.05 + i * 0.1, mouse: [960 - i * 7, 540 - i * 0.6] })), { at: 5.5, mouseup: true }],
  },
  // 3 · morning: granny calls you to sit down for tea in the yard (the game's own dialogue framing)
  {
    id: 'tea', dur: 6.6, save: 'promo', hide: 'ui',
    css: '.objective-card, .utility-controls, .clock-tag, .gang-strip { visibility: hidden !important; }',
    setup: [{ eval: '__debug.day(0.03)', wait: 2500 }, { eval: '__debug.goto("granny", 1.6)', wait: 2000 }],
    actions: [{ at: 0.3, tap: 'e' }, { at: 1.4, tap: 'e' }],
  },
  // 4a · running under the arcades with the gang, the lanterns overhead (the street is short: one bar)
  {
    id: 'qilou', dur: 3.0, save: 'promo', hide: 'play',
    setup: [{ eval: '__debug.day(0.42)', wait: 2500 }, { eval: '__debug.teleport(4, 47, 4, 58)', wait: 1500 }, { down: 'Shift+w', wait: 500 }],
  },
  // 4b · the beef-ball man at his counter, calling 「牛肉丸——手捶的——」
  {
    id: 'beefball', dur: 4.0, save: 'promo', hide: 'play',
    setup: [{ eval: '__debug.day(0.45)', wait: 2500 }, { eval: '__debug.goto("beefman", 1.6)', wait: 2000 }],
    cam: `(t, dur) => {
      const d = __debug, cam = d.camera, m = d.residents.get('beefman');
      d.follow.update = () => {};
      const n = m.position.clone().normalize(), f = m.forward.clone(), s = f.clone().cross(n).normalize();
      const k = t / dur, e = k * k * (3 - 2 * k);
      cam.position.copy(m.position).addScaledVector(f, 2.1 - e * 0.5).addScaledVector(s, -0.9 + e * 0.5).addScaledVector(n, 1.35);
      cam.up.copy(n);
      cam.lookAt(m.position.clone().addScaledVector(n, 1.05));
      cam.updateMatrixWorld();
    }`,
  },
  // 5 · the six kids in a line behind you across the paddies: a yingge troupe (camera ahead, walking toward it)
  {
    id: 'troupe', dur: 7.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.55)', wait: 2500 }, { eval: '__debug.arrive("fields")', wait: 2500 }, { eval: '__debug.orbit(698, -40)', wait: 400 }, { down: 's', wait: 700 }],
    cam: swing(0.25),
  },
  // 6 · into granny's 下山虎: the door, the fade, the sky-well and the hall at full size
  {
    id: 'home', dur: 8.2, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.35)', wait: 2500 }, { eval: '__debug.goto("home_door", -1.8)', wait: 1800 }],
    actions: [{ at: 0.0, down: 'w' }, { at: 6.4, up: 'w' }],
  },
  // 7a · the market: Hunyuan sellers and shoppers between the stalls (a slow push in)
  {
    id: 'market', dur: 3.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.2)', wait: 2500 }, { eval: '__debug.teleport(8, 31.5)', wait: 2500 }],
    cam: around('market', smooth(2.9, 2.5), smooth(1.35, 1.28), smooth(0, 0.08), 0.8),
  },
  // 7b · the village dog trots across granny's yard (a camera that keeps the dog in frame)
  {
    id: 'dog', dur: 4.4, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.25)', wait: 2000 }, { eval: '__debug.goto("dog", 2.4)', wait: 1500 }],
    cam: `(t, dur) => {
      const d = __debug, cam = d.camera, dog = d.residents.get('dog');
      d.follow.update = () => {};
      const n = dog.position.clone().normalize(), f = dog.forward.clone(), s = f.clone().cross(n).normalize();
      const k = t / dur;
      cam.position.copy(dog.position).addScaledVector(f, 1.5 - k * 0.3).addScaledVector(s, 0.9 + k * 0.6).addScaledVector(n, 0.55);
      cam.up.copy(n);
      cam.lookAt(dog.position.clone().addScaledVector(n, 0.32));
      cam.updateMatrixWorld();
    }`,
  },
  // 8 · the collection book: foods, old things, badges
  {
    id: 'book', dur: 5.6, save: 'promo', hide: 'ui',
    css: '.objective-card, .utility-controls, .clock-tag, .gang-strip { visibility: hidden !important; }',
    setup: [{ eval: '__debug.day(0.3)', wait: 2000 }, { tap: 'j', wait: 1500 }],
    // 美食 as the voice says 「尝遍十六样潮汕味」, 物件 on 「捡齐老物件」, then the 下山虎 card
    actions: [{ at: 0.35, click: '.book-tabs button:nth-child(2)' }, { at: 2.05, click: '.book-tabs button:nth-child(3)' }, { at: 3.5, click: '.book-card:nth-child(15)' }],
  },
  // 9a · dusk: the procession with the sedan crossing the pontoon bridge under an orange sky
  {
    id: 'dusk', dur: 5.6, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.66)', wait: 2500 }, { eval: '__debug.teleport(-28.5, 8, -32, 8)', wait: 1500 }, { eval: '__debug.orbit(300, -70)', wait: 300 }, { down: 'w', wait: 2500 }],
    cam: swing(0.6),
  },
  // 9b · night: fireworks over the river at the pontoon bridge
  {
    id: 'fireworks', dur: 3.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.98)', wait: 2500 }, { eval: '__debug.teleport(-28.5, 8, -32, 8)', wait: 2000 }],
    actions: [{ at: 0.05, eval: '__debug.fireworks(5)' }, { at: 1.0, eval: '__debug.fireworks(5)' }, { at: 1.9, eval: '__debug.fireworks(5)' }],
    cam: track(`(t, dur) => -3.4 - t * 0.2`, 0.5, `(t, dur) => 1.3 + t * 0.2`, 2.6, 3.0),
  },
  // 10 · the planet at night for the end card
  {
    id: 'end', dur: 8.2, save: 'promo', hide: 'clean',
    css: '.overview-places, .overview-strip, .overview-tags, .overview-hint { display: none !important; }',
    setup: [{ eval: '__debug.day(0.97)', wait: 2000 }, { tap: 'm', wait: 3500 }, { mouse: [960, 540] }],
    actions: [{ at: 0, mousedown: true }, ...Array.from({ length: 81 }, (_, i) => ({ at: 0.05 + i * 0.1, mouse: [960 - i * 4, 540] })), { at: 8.15, mouseup: true }],
  },
  // ---- the long cut (v2): jumps across the planet and more places with their own sounds
  ...['laocuo:阿嬷家:0.08', 'qilou:骑楼街:0.4', 'harbor:渔港:0.45', 'teahill:茶山:0.5'].map((spec) => {
    const [key, name, day] = spec.split(':')
    // open the globe, pick the place in the list (the globe turns to it), press 去: the fly-down and landing
    return {
      id: `jump-${key}`, dur: 7.0, save: 'promo', hide: 'play',
      css: '.objective-card, .utility-controls, .clock-tag, .gang-strip { visibility: hidden !important; }',
      setup: [{ eval: `__debug.day(${day})`, wait: 2000 }, { tap: 'm', wait: 3200 }],
      actions: [{ at: 0.5, click: `.place-row:has-text("${name}") .place-main` }, { at: 2.0, click: `.place-row:has-text("${name}") .place-go` }, { at: 5.0, down: 'w' }],
    }
  }),
  // the harbor: the red-headed junk, gulls, the fishermen
  {
    id: 'harbor', dur: 6.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.45)', wait: 2000 }, { eval: '__debug.goto("captain", 2.2)', wait: 2000 }, { eval: '__debug.orbit(-420, -60)', wait: 1500 }],
    cam: swing(-0.45),
  },
  // the temple square: the opera actor and the stage
  {
    id: 'temple', dur: 6.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.5)', wait: 2000 }, { eval: '__debug.goto("actor", 2.4)', wait: 2000 }, { eval: '__debug.orbit(200, -50)', wait: 1500 }],
    cam: swing(-0.5),
  },
  // the tea hill: terraces, the tea farmer, the sea of fields below
  {
    id: 'teahill', dur: 6.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.3)', wait: 2000 }, { eval: '__debug.goto("teafarmer", 2.6)', wait: 2000 }, { eval: '__debug.orbit(150, -40)', wait: 1500 }],
    cam: swing(0.6),
  },
  // the market again, longer (its cries are the point)
  {
    id: 'market2', dur: 6.0, save: 'promo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.2)', wait: 2500 }, { eval: '__debug.teleport(8, 31.5)', wait: 2500 }],
    cam: around('market', smooth(3.2, 2.3), smooth(1.4, 1.25), smooth(-0.15, 0.15), 0.8),
  },
  // the old grass-jelly seller on his round with the shoulder pole: his own call is the soundtrack here
  {
    id: 'caoguo', dur: 10.6, save: 'solo', hide: 'clean',
    // the player and the gang wait up the road, out of the picture
    setup: [{ eval: '__debug.day(0.15)', wait: 2000 }, { eval: '__debug.goto("caoguo", -3.5)', wait: 1500 }],
    cam: `(t, dur) => {
      const d = __debug, cam = d.camera, m = d.residents.get('caoguo');
      d.follow.update = () => {};
      const n = m.position.clone().normalize(), f = m.forward.clone(), s = f.clone().cross(n).normalize();
      const k = t / dur, e = k * k * (3 - 2 * k);
      cam.position.copy(m.position).addScaledVector(f, 2.6 - e * 0.6).addScaledVector(s, 1.3 - e * 0.5).addScaledVector(n, 1.25);
      cam.up.copy(n);
      cam.lookAt(m.position.clone().addScaledVector(n, 1.0));
      cam.updateMatrixWorld();
    }`,
  },
]
