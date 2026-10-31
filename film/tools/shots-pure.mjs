/**
 * Shots for the music-only cut (no narration, no captions): the planet shown off for itself. Same
 * format as shots.mjs. Every walk-about shot uses the `solo` save, so no troupe trails the player;
 * the troupe appears only where it belongs, dancing in formation at a parade station.
 */

/** Lat/lon (degrees) → unit vector, as in the game (lat = asin(y), lon = atan2(x, z)). */
const LL = `const D2R = Math.PI / 180, V = __debug.camera.position.constructor;
  const ll = (la, lo) => new V(Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R), Math.cos(la * D2R) * Math.cos(lo * D2R));`

/** Ease: 'lin' | 'smooth' (both ends) | 'out' (fast start, settles) | 'in'. */
const EASE = `const E = { lin: (k) => k, smooth: (k) => k * k * (3 - 2 * k), out: (k) => 1 - (1 - k) * (1 - k), in: (k) => k * k };`

/**
 * A drone camera on a target: `target` is 'spot:<id>', 'npc:<id>' (followed live) or [lat, lon]. The
 * camera looks at the target raised `look` above it, sitting `dist` away on `bearing` degrees (0 = in
 * front of the spot or person, along their forward; 90 = to their right; for [lat, lon], 0 = north)
 * and `alt` above. Any number may be [from, to], eased over the shot.
 */
const drone = ({ target, look = 1, dist, alt, bearing, fov = 45, ease = 'smooth', lead = 0 }) => `(t, dur) => {
  ${LL} ${EASE}
  const d = __debug, cam = d.camera;
  d.follow.update = () => {};
  const e = E['${ease}'](Math.min(1, t / dur));
  const L = (v) => Array.isArray(v) ? v[0] + (v[1] - v[0]) * e : v;
  const tg = ${JSON.stringify(target)};
  let n, f, T;
  if (Array.isArray(tg)) {
    n = ll(L(tg[0]), L(tg[1]));
    f = new V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    T = n.clone().multiplyScalar(d.world.sampleRadius(n));
  } else {
    const [kind, id] = tg.split(':');
    const a = kind === 'npc' ? d.residents.get(id) : d.world.anchors.spots[id];
    T = a.position.clone(); n = T.clone().normalize(); f = a.forward.clone().addScaledVector(n, -a.forward.dot(n)).normalize();
  }
  const s = f.clone().cross(n).normalize();
  T.addScaledVector(n, L(${JSON.stringify(look)})).addScaledVector(f, L(${JSON.stringify(lead)}));
  const B = L(${JSON.stringify(bearing)}) * D2R, D = L(${JSON.stringify(dist)});
  cam.position.copy(T).addScaledVector(f, Math.cos(B) * D).addScaledVector(s, -Math.sin(B) * D).addScaledVector(n, L(${JSON.stringify(alt)}));
  cam.up.copy(n);
  cam.fov = L(${JSON.stringify(fov)}); cam.updateProjectionMatrix();
  cam.lookAt(T);
  cam.updateMatrixWorld();
}`

/**
 * From space down to the street in one move: the camera starts `h0` above a point `out` in front of
 * a spot (a door), looking straight down (the whole planet in frame), and comes down on an exponential (a
 * steady zoom) to `h1`, tipping up late to stand `back` from the point and look at the spot.
 */
const dive = ({ spot, out = 4, h0 = 70, h1 = 2, back = 4, spin = 120, ease = 'smooth' }) => `(t, dur) => {
  ${LL} ${EASE}
  const d = __debug, cam = d.camera, a = d.world.anchors.spots['${spot}'];
  d.follow.update = () => {};
  const e = E['${ease}'](Math.min(1, t / dur));
  const n0 = a.position.clone().normalize(), f0 = a.forward.clone().addScaledVector(n0, -a.forward.dot(n0)).normalize();
  // (a spot's forward points out of the door: the yard is in front, the camera ends out there looking in)
  const n = a.position.clone().addScaledVector(f0, ${out}).normalize();
  const T = n.clone().multiplyScalar(d.world.sampleRadius(n) + 1);
  const f = f0.clone().negate().addScaledVector(n, f0.dot(n)).normalize(), s = f.clone().cross(n).normalize();
  const h = ${h0} * Math.pow(${h1} / ${h0}, e);
  // how far the camera has tipped from straight down (0) to level (1): late in the fall
  const tip = Math.pow(Math.max(0, (e - 0.45) / 0.55), 1.4);
  const B = ${spin} * (1 - e) * D2R;
  const dir = f.clone().multiplyScalar(Math.cos(B)).addScaledVector(s, Math.sin(B));
  cam.position.copy(T).addScaledVector(dir, -${back} * tip - 0.02).addScaledVector(n, h);
  cam.up.copy(dir.clone().lerp(n, tip).normalize());
  cam.lookAt(T.clone().addScaledVector(dir, 5 * tip));
  cam.updateMatrixWorld();
}`

/** Keep the game's own follow camera (it never goes through walls) and swing it slowly. */
const swing = (dx) => `(t, dur) => __debug.orbit(${dx}, 0)`

/** The troupe in formation at a parade station (as the game's own station dance places them). */
const formation = (station) => `(() => {
  const d = __debug, st = d.world.anchors.spots['${station}'];
  d.director.host.costume?.(true);
  d.gang.active = false;
  const side = st.normal.clone().cross(st.forward).normalize();
  const ground = (p) => p.normalize().multiplyScalar(d.world.sampleRadius(p));
  d.gang.residents().forEach((r, i) => {
    const row = Math.floor(i / 2), file = i % 2 ? 1 : -1;
    const p = ground(st.position.clone().addScaledVector(side, file * 0.75).addScaledVector(st.forward, 0.9 + row * 0.85));
    r.place({ position: p, normal: p.clone().normalize(), forward: st.forward.clone().negate() }, 'pose');
  });
  const me = ground(st.position.clone().addScaledVector(st.forward, -0.1));
  d.director.host.movePlayer({ position: me, normal: me.clone().normalize(), forward: st.forward.clone().negate() });
  window.__clack = (g = 'slap', s = 0.3) => { d.director.host.playerGesture(g, s); for (const r of d.gang.residents()) r.perform(g, s); };
})()`

/** A camera in a spot's frame (the formation at a station): `along` + forward of the station, `side`, `up`; looks at a point `at` along. */
const onSpot = (station, { along, side, up, at = 1.2, lookUp = 0.85, fov = 45 }) => `(t, dur) => {
  ${EASE}
  const d = __debug, cam = d.camera, st = d.world.anchors.spots['${station}'];
  d.follow.update = () => {};
  const e = E.smooth(Math.min(1, t / dur));
  const L = (v) => Array.isArray(v) ? v[0] + (v[1] - v[0]) * e : v;
  const n = st.normal, f = st.forward, s = n.clone().cross(f).normalize();
  cam.position.copy(st.position).addScaledVector(f, L(${JSON.stringify(along)})).addScaledVector(s, L(${JSON.stringify(side)})).addScaledVector(n, L(${JSON.stringify(up)}));
  cam.up.copy(n);
  cam.fov = L(${JSON.stringify(fov)}); cam.updateProjectionMatrix();
  cam.lookAt(st.position.clone().addScaledVector(f, L(${JSON.stringify(at)})).addScaledVector(n, L(${JSON.stringify(lookUp)})));
  cam.updateMatrixWorld();
}`

/** Stick clacks on the beat (the music is 110 BPM), from `first` for `count` beats; a jump on every fourth. */
const BEAT = 0.5457
const clacks = (first, count) => Array.from({ length: count }, (_, i) => ({ at: +(first + i * BEAT).toFixed(3), eval: `__clack(${i % 4 === 3 ? "'hop', 0.4" : ''})` }))

/** Fireworks over a point `ahead` of a spot. */
const FW = (spot, ahead, count) => `(() => { const d = __debug, st = d.world.anchors.spots['${spot}'];
  const p = st.position.clone().addScaledVector(st.forward, ${ahead}).normalize();
  d.fireworks(${count}, Math.asin(p.y) * 180 / Math.PI, Math.atan2(p.x, p.z) * 180 / Math.PI); })()`

const NIGHT_DANCE = [{ eval: '__debug.day(0.93)', wait: 2500 }, { eval: '__debug.goto("st_qilou", 0.6)', wait: 2500 }, { eval: formation('st_qilou'), wait: 1500 }]
const GLOBE_CLEAN = '.overview-places, .overview-strip, .overview-tags, .overview-hint { display: none !important; }'

export const SHOTS = [
  // ---- the cold open: the troupe at night, sticks on the beat, fireworks behind
  {
    id: 'open', dur: 4.5, save: 'promo', hide: 'clean', setup: NIGHT_DANCE,
    actions: [{ at: 0.0, eval: FW('st_qilou', 9, 4) }, { at: 1.5, eval: FW('st_qilou', 8, 4) }, { at: 3.0, eval: FW('st_qilou', 10, 4) }, ...clacks(0.2, 8)],
    cam: onSpot('st_qilou', { along: [-2.3, -1.7], side: [0.5, 0.25], up: [0.55, 0.7], at: 0.9, lookUp: [0.95, 0.85], fov: 42 }),
  },
  // ---- from space straight down into granny's yard
  {
    id: 'dive', dur: 4.6, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.12)', wait: 2000 }, { eval: '__debug.goto("home_door", 4.5)', wait: 2500 }],
    cam: dive({ spot: 'home_door', out: 3.5, h0: 75, h1: 1.9, back: 4.5, spin: 140 }),
  },
  // granny at her tea table
  {
    id: 'granny', dur: 4.5, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.12)', wait: 2000 }, { eval: '__debug.goto("granny", 3.2)', wait: 2000 }],
    cam: drone({ target: 'npc:granny', look: 0.7, dist: [2.1, 1.7], alt: [0.55, 0.45], bearing: [35, 0], fov: 40 }),
  },
  // inside granny's 下山虎 at full size: the fade, the sky-well, the hall
  {
    id: 'home', dur: 7.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.16)', wait: 2500 }, { eval: '__debug.goto("home_door", -1.8)', wait: 1800 }],
    actions: [{ at: 0.0, down: 'w' }, { at: 4.9, up: 'w' }],
  },
  // the old grass-jelly seller on his round: a camera standing by the road ahead of him, panning as he comes past
  {
    id: 'caoguo', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.15)', wait: 2000 }, { eval: '__debug.goto("caoguo", -7)', wait: 600 }],
    cam: `(t, dur) => {
      const d = __debug, cam = d.camera, m = d.residents.get('caoguo');
      d.follow.update = () => {};
      if (!window.__cg) { const n = m.position.clone().normalize(), f = m.forward.clone(); window.__cg = { p: m.position.clone(), n, f, s: f.clone().cross(n).normalize() }; }
      const g = window.__cg;
      cam.position.copy(g.p).addScaledVector(g.f, 2.9).addScaledVector(g.s, 1.5).addScaledVector(g.n, 1.05);
      cam.up.copy(g.n);
      cam.lookAt(m.position.clone().addScaledVector(m.position.clone().normalize(), 0.9));
      cam.updateMatrixWorld();
    }`,
  },
  // ---- over the village: the comb of 下山虎 and 四点金, rising
  {
    id: 'roofs', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.3)', wait: 2000 }, { eval: '__debug.goto("home_door", -4)', wait: 2500 }],
    cam: drone({ target: [6.5, -1], look: 0.5, dist: [9, 7], alt: [4, 9], bearing: [150, 200], fov: 50 }),
  },
  // the arcade street by day: a glide down the middle under the lanterns
  {
    id: 'qilou', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.4)', wait: 2000 }, { eval: '__debug.goto("st_qilou", -5)', wait: 2500 }],
    cam: onSpot('st_qilou', { along: [-9, -4.5], side: 0, up: [2.6, 1.8], at: 3, lookUp: 1.2, fov: 50 }),
  },
  // the beef-ball man pounding at his counter
  {
    id: 'beefball', dur: 4.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.45)', wait: 2500 }, { eval: '__debug.goto("beefman", 1.6)', wait: 2000 }],
    actions: [{ at: 0, eval: "__debug.residents.get('beefman').perform('work', 10)" }],
    cam: drone({ target: 'npc:beefman', look: 1.05, dist: [2.1, 1.6], alt: [0.35, 0.3], bearing: [-25, -8], fov: 42 }),
  },
  // sounds of home: the goose shop chopping, the oyster-omelette wok, the village dog barking
  {
    id: 'goose', dur: 3.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.45)', wait: 2000 }, { eval: '__debug.goto("gooseaunt", 3.2)', wait: 2000 }],
    actions: [{ at: 0, eval: "__debug.residents.get('gooseaunt').perform('work', 10)" }],
    cam: drone({ target: 'npc:gooseaunt', look: 1.0, dist: [1.5, 1.3], alt: [0.2, 0.15], bearing: [8, -4], fov: 42 }),
  },
  {
    id: 'oyster', dur: 3.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.5)', wait: 2000 }, { eval: '__debug.goto("oyster", 1.7)', wait: 2000 }],
    actions: [{ at: 0, eval: "__debug.residents.get('oyster').perform('work', 10)" }],
    cam: drone({ target: 'npc:oyster', look: 1.0, dist: [1.9, 1.6], alt: [0.3, 0.25], bearing: [30, 15], fov: 40 }),
  },
  {
    id: 'dog', dur: 3.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.2)', wait: 2000 }, { eval: '__debug.goto("dog", 3.2)', wait: 2500 }],
    actions: [{ at: 0.1, eval: "__debug.residents.get('dog').perform('cheer', 0.7)" }, { at: 1.15, eval: "__debug.residents.get('dog').perform('cheer', 0.7)" }],
    cam: drone({ target: 'npc:dog', look: 0.3, dist: [1.3, 1.1], alt: [0.1, 0.08], bearing: [20, 8], fov: 40 }),
  },
  // the market between the stalls
  {
    id: 'market', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.2)', wait: 2500 }, { eval: '__debug.teleport(8, 31.5)', wait: 2500 }],
    cam: drone({ target: 'spot:market', look: 0.8, dist: [3.4, 2.4], alt: [0.6, 0.45], bearing: [-10, 12], fov: 46 }),
  },
  // the globe: pick 骑楼街 in the list, the planet turns to it, 去, and down onto the street
  {
    id: 'jump', dur: 6.0, save: 'solo', hide: 'play',
    css: '.objective-card, .utility-controls, .clock-tag, .gang-strip { visibility: hidden !important; }',
    setup: [{ eval: '__debug.day(0.4)', wait: 2000 }, { tap: 'm', wait: 3200 }],
    actions: [{ at: 0.4, click: '.place-row:has-text("骑楼街") .place-main' }, { at: 1.8, click: '.place-row:has-text("骑楼街") .place-go' }],
  },
  // the harbor: the red-headed junk, from the air
  {
    id: 'harbor', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.45)', wait: 2000 }, { eval: '__debug.goto("captain", 2.2)', wait: 2500 }],
    cam: drone({ target: 'spot:farewell', look: 1, dist: [11, 8.5], alt: [5, 3.2], bearing: [140, 190], fov: 48 }),
  },
  // mid shots: two old men brewing tea on the stone bench under the banyan
  {
    id: 'banyan-a', dur: 4.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.35)', wait: 2000 }, { eval: '__debug.goto("uncleA", -5)', wait: 2500 }],
    cam: drone({ target: 'npc:uncleA', look: 0.6, lead: 1.0, dist: [3.8, 3.2], alt: [1.4, 1.1], bearing: [80, 100], fov: 46 }),
  },
  // mid shots: two old men brewing tea on the stone bench under the banyan
  {
    id: 'banyan-b', dur: 4.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.35)', wait: 2000 }, { eval: '__debug.goto("uncleA", -5)', wait: 2500 }],
    cam: drone({ target: 'npc:uncleA', look: 0.6, lead: 1.0, dist: [3.8, 3.2], alt: [1.4, 1.1], bearing: [-80, -100], fov: 46 }),
  },
  // the red-headed junk at the quay, from the middle distance
  {
    id: 'junk-a', dur: 4.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.42)', wait: 2000 }, { eval: '__debug.goto("captain", 2.2)', wait: 2500 }],
    cam: drone({ target: 'spot:farewell', look: 1.5, dist: [7.5, 6.2], alt: [2.0, 1.6], bearing: [160, 190], fov: 46 }),
  },
  // the red-headed junk at the quay, from the middle distance
  {
    id: 'junk-b', dur: 4.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.42)', wait: 2000 }, { eval: '__debug.goto("captain", 2.2)', wait: 2500 }],
    cam: drone({ target: 'spot:farewell', look: 1.5, dist: [7.5, 6.2], alt: [2.0, 1.6], bearing: [-20, 10], fov: 46 }),
  },
  // the temple square and its opera stage
  {
    id: 'temple', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.5)', wait: 2000 }, { eval: '__debug.goto("st_temple", -3)', wait: 2500 }],
    cam: drone({ target: 'spot:st_temple', look: 1.5, dist: [10, 8], alt: [5, 3.5], bearing: [-30, 15], fov: 48 }),
  },
  // the tea hill: terraces and the farmer
  {
    id: 'teahill', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.3)', wait: 2000 }, { eval: '__debug.goto("teafarmer", 2.6)', wait: 2500 }],
    cam: drone({ target: 'npc:teafarmer', look: 1, dist: [12, 9], alt: [7, 4.5], bearing: [20, 70], fov: 48 }),
  },
  // the ancestral hall
  {
    id: 'citang', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.55)', wait: 2000 }, { eval: '__debug.goto("st_citang", -3)', wait: 2500 }],
    cam: drone({ target: 'spot:st_citang', look: 1.5, dist: [11, 8], alt: [4, 6], bearing: [-20, 25], fov: 48 }),
  },
  // the pagoda on its hill, circled from the air
  {
    id: 'pagoda', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.62)', wait: 2000 }, { eval: '__debug.arrive("pagoda")', wait: 2500 }],
    cam: drone({ target: [50, 115], look: 3, dist: [13, 11], alt: [3, 5], bearing: [200, 250], fov: 50 }),
  },
  // the planet turning through an afternoon into the night
  {
    id: 'timelapse', dur: 6.0, save: 'solo', hide: 'clean', css: GLOBE_CLEAN,
    setup: [{ eval: '__debug.hour(14)', wait: 1500 }, { tap: 'm', wait: 3500 }, { mouse: [960, 540] }],
    actions: [{ at: 0, mousedown: true }, ...Array.from({ length: 59 }, (_, i) => ({ at: 0.05 + i * 0.1, mouse: [960 - i * 6, 540] })), { at: 5.95, mouseup: true }],
    cam: `(t, dur) => __debug.hour(14 + 7.5 * (t / dur))`,
  },
  // blue hour on the arcade street: the lanterns lit, high and gliding
  {
    id: 'bluehour', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.86)', wait: 2500 }, { eval: '__debug.goto("st_qilou", -5)', wait: 2500 }],
    cam: onSpot('st_qilou', { along: [6, 1], side: 0, up: [4.2, 2.6], at: -4, lookUp: 0.6, fov: 50 }),
  },
  // ---- the dance at the station: wide, faces, from above
  {
    id: 'dance-wide', dur: 5.0, save: 'promo', hide: 'clean', setup: NIGHT_DANCE,
    actions: [{ at: 0.1, eval: FW('st_qilou', 9, 4) }, { at: 2.4, eval: FW('st_qilou', 10, 4) }, ...clacks(0.2, 9)],
    cam: onSpot('st_qilou', { along: [-3.4, -2.9], side: [0.6, -0.5], up: [1.1, 1.3], at: 1.4, lookUp: 0.9, fov: 46 }),
  },
  {
    id: 'dance-face', dur: 4.5, save: 'promo', hide: 'clean', setup: NIGHT_DANCE,
    actions: [{ at: 1.0, eval: FW('st_qilou', 9, 3) }, ...clacks(0.2, 8)],
    cam: onSpot('st_qilou', { along: [0.1, 0.25], side: [-1.3, -1.15], up: [0.85, 0.8], at: 1.0, lookUp: 0.85, fov: 36 }),
  },
  {
    id: 'dance-top', dur: 5.0, save: 'promo', hide: 'clean', setup: NIGHT_DANCE,
    actions: [{ at: 0.1, eval: FW('st_qilou', 6, 5) }, { at: 1.6, eval: FW('st_qilou', 8, 5) }, { at: 3.2, eval: FW('st_qilou', 7, 6) }, ...clacks(0.2, 9)],
    cam: onSpot('st_qilou', { along: [-1.8, -3.2], side: 0, up: [3.4, 6.8], at: 1.4, lookUp: 0.5, fov: 50 }),
  },
  // fireworks over the river by the pontoon bridge (the v5 camera, low behind the player, looking up)
  {
    id: 'fireworks', dur: 5.0, save: 'solo', hide: 'clean',
    setup: [{ eval: '__debug.day(0.98)', wait: 2500 }, { eval: '__debug.teleport(-28.5, 8, -32, 8)', wait: 2000 }],
    actions: [{ at: 0.05, eval: '__debug.fireworks(5)' }, { at: 1.1, eval: '__debug.fireworks(5)' }, { at: 2.2, eval: '__debug.fireworks(6)' }, { at: 3.4, eval: '__debug.fireworks(6)' }],
    cam: `(t, dur) => {
      const d = __debug, P = d.player, cam = d.camera;
      d.follow.update = () => {};
      const n = P.renderNormal ?? P.normal, f = P.renderForward ?? P.forward, s = f.clone().cross(n).normalize();
      const base = P.renderPosition ?? P.position;
      cam.position.copy(base).addScaledVector(f, -3.4 - t * 0.2).addScaledVector(n, 0.5).addScaledVector(s, 1.3 + t * 0.2);
      cam.up.copy(n);
      cam.lookAt(base.clone().addScaledVector(n, 2.6).addScaledVector(f, 3.0));
      cam.updateMatrixWorld();
    }`,
  },
  // the planet at night for the title
  {
    id: 'end', dur: 9.0, save: 'solo', hide: 'clean', css: GLOBE_CLEAN,
    setup: [{ eval: '__debug.hour(21.5)', wait: 2000 }, { tap: 'm', wait: 3500 }, { mouse: [960, 540] }],
    actions: [{ at: 0, mousedown: true }, ...Array.from({ length: 89 }, (_, i) => ({ at: 0.05 + i * 0.1, mouse: [960 + i * 2.5, 540] })), { at: 8.95, mouseup: true }],
  },
]
