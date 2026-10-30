import { loadDog } from './character/modelDog';
import { onTeochewWord } from './ui/teochew';
import { setSkinView } from './character';
import { setCostume } from './character/costume';
import './style.css';
import { Scene, Color, WebGLRenderer, PerspectiveCamera, HemisphereLight, DirectionalLight, Vector3, Vector2, Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, Quaternion, Raycaster } from 'three';
import { createToonMaterial } from './art/toon';
import { createWorld } from './world';
import { homeInterior } from './world/laocuo-inside';
import { loadPeople } from './character/people';
import { riverDistance } from './world/terrain';
import { Player } from './player';
import { FollowCamera } from './camera';
import { createResidents, updateResidents } from './residents';
import { groundRadius } from './residents/ground';
import { createEnvironmentFx } from './fx';
import { createFireworks } from './fx/fireworks';
import { createProcession } from './procession';
import { GameUI, snapshotCanvas } from './ui';
import { Bubbles, type BubbleStyle } from './ui/bubbles';
import { composeEssay, saveClip, savePostcard, STAMP_TEXT } from './ui/postcard';
import { canRecordClips, startClip, type ClipRecorder } from './recorder';
import { GameSound } from './audio';
import { createInkRenderer } from './render';
import { AdaptiveQuality } from './performance';
import { sphereTangent, turnHeading } from './sphere';
import { createPlanetLighting } from './lighting';
import { JourneyPersistence } from './journey';
import { createPlanetSky } from './sky';
import { createPlanetShadows } from './shadows';
import { CinematicCamera } from './cinematic';
import { getLanguage, languageTag, subscribeLanguage } from './i18n';
import { gameText } from './game-copy';
import { StoryDirector, type Action, type Carry, type Shot, type StoryHost } from './chapter/director';
import { StoryProgress } from './chapter/progress';
import { playerNick, storyText } from './chapter/text';
import { DISTRICTS, FOODS, FRIENDS, FRIEND_COLORS, dir, type DistrictId, type FriendId, type NpcId, PLANET_RADIUS } from "./chapter/data";
import { OverviewCamera, OVERVIEW_DISTANCE, type CameraPose } from './overview/camera';
import { labelFade, labelNormal, nearestStand, stepAcross, overviewRefusal, placeArrival, type Arrival, type StandProbe } from './overview/places';
import type { OverviewTag, PlaceRow, PeopleRow } from './ui/overview';
import { BADGES, BADGE_IDS, FOOD_MEMORY, THINGS, book, earnedBadges, foodDistrict, foodOwner, pick, placeStats, type ThingDef } from './chapter/collection';
import { Collectibles } from './collect';
import { placeIcon } from './ui/place-icons';
import { uiCopy } from './ui-copy';
import type { StoryKey } from './chapter/script';
import type { Gesture, Resident } from './contracts';
import { revivalUniforms } from './art/revival';
import { toonShared } from './art/toon';
import { Gang } from './gang';
import type { Minigame } from './play/minigames';
import type { Voice } from './audio';
import { DEFAULT_WARDROBE, WARDROBE_SAVE_KEY, parseWardrobeSave, serializeWardrobe, type WardrobeState } from './character/outfit';

const PHOTO_KEY = 'chaoshan:photo:v1';
const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function localizePage() {
  document.documentElement.lang = languageTag(getLanguage());
  document.title = gameText('pageTitle');
  document.querySelector('meta[name="description"]')?.setAttribute('content', gameText('description'));
  document.querySelector('#world canvas')?.setAttribute('aria-label', gameText('canvas'));
}
localizePage(); subscribeLanguage(localizePage);

const ui = new GameUI(document.querySelector<HTMLElement>('#ui')!);
const bubbles = new Bubbles(ui.bubbleLayer);
const sound = new GameSound();
// CC0 field recordings (docs/ASSETS.md); everything else is synthesized.
sound.registerSample('music.summer', '/audio/guzheng-roaming.mp3');
sound.registerSample('bell', '/audio/bicycle-bell-cc0.mp3');
ui.onSound = enabled => sound.setEnabled(enabled);
document.querySelector('#ui')!.addEventListener('click', event => {
  if ((event.target as Element).closest('button')) sound.ui('click');
});
addEventListener('visibilitychange', () => sound.setPaused(document.hidden));

async function boot() {
  await Promise.all([loadPeople(), loadDog()]);
  const scene = new Scene();
  scene.background = new Color('#f3ead2');
  const renderer = new WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  const lowMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const recordingDPR = Number(new URLSearchParams(location.search).get('dpr')) || 0;
  const maximumDPR = recordingDPR || Math.min(devicePixelRatio, lowMemory && lowMemory <= 4 ? 1.15 : 1.5);
  renderer.setPixelRatio(maximumDPR);
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = 'srgb';
  renderer.domElement.setAttribute('aria-label', gameText('canvas'));
  document.querySelector('#world')!.replaceChildren(renderer.domElement);
  const camera = new PerspectiveCamera(45, innerWidth / innerHeight, .1, 200);
  const ambientLight = new HemisphereLight('#fff5df', '#537d76', 2);
  scene.add(ambientLight);
  const sunlight = new DirectionalLight('#fff0d5', 2.1);
  sunlight.position.copy(toonShared.uLightPosition.value);
  scene.add(sunlight);
  // Always in full color: this planet has no paper/revival state.
  revivalUniforms.uForceAlive.value = 1;
  revivalUniforms.uGlobalLife.value = 1;

  ui.setLoadingProgress(10);
  ui.setLoading(() => gameText('loadingExpand'));
  const world = await createWorld();
  sound.setEmitters(world.emitters ?? []);
  ui.setLoadingProgress(45, () => gameText('loadingThread'));
  const sky = createPlanetSky();
  const fx = await createEnvironmentFx(world);
  const fireworks = createFireworks();
  scene.add(world.group, world.dynamicGroup, sky.mesh, fx.group, fireworks.points);
  world.group.updateMatrixWorld(true);
  let look: WardrobeState = { ...DEFAULT_WARDROBE };
  try { look = parseWardrobeSave(localStorage.getItem(WARDROBE_SAVE_KEY)) ?? look; } catch { /* storage blocked: default look */ }
  const player = new Player(world, world.spawnNormal.clone(), look);
  scene.add(player.group);
  const follow = new FollowCamera(camera);
  // ---- wardrobe: the camera swings round to the player's front; pieces change live
  let wardrobeView: { angle: number; blend: number } | null = null;
  ui.wardrobe = {
    open: () => { wardrobeView = { angle: 0, blend: 0 }; player.group.userData.cameraVisibility = 1; return { ...look }; },
    change: next => {
      look = next;
      player.setLook(next);
      try { localStorage.setItem(WARDROBE_SAVE_KEY, serializeWardrobe(next)); } catch { /* session only */ }
    },
    close: () => { wardrobeView = null; follow.reset(player); },
    turn: dx => { if (wardrobeView) wardrobeView.angle -= dx; },
  };
  const showcase = { eye: new Vector3(), look: new Vector3(), side: new Vector3(), around: new Vector3() };
  function wardrobeCamera(dt: number) {
    const view = wardrobeView!;
    view.blend = Math.min(1, view.blend + dt * 2.2);
    const up = player.renderNormal, front = player.renderForward;
    const narrow = innerWidth < 720 || innerWidth < innerHeight;
    const height = player.character.height;
    showcase.around.copy(front).applyAxisAngle(up, view.angle);
    showcase.side.crossVectors(showcase.around, up).normalize();
    const distance = narrow ? 2.45 : 2.35;
    const target = showcase.look.copy(player.renderPosition).addScaledVector(up, height * (narrow ? 0.34 : 0.55));
    // keep the player clear of the sheet: off to the left on wide screens, above it on phones
    if (!narrow) target.addScaledVector(showcase.side, -0.62);
    const eye = showcase.eye.copy(player.renderPosition).addScaledVector(up, height * 0.62).addScaledVector(showcase.around, distance);
    if (!narrow) eye.addScaledVector(showcase.side, -0.5);
    const k = view.blend < 1 ? 1 - Math.exp(-dt * 7) : 1;
    camera.position.lerp(eye, k);
    camera.up.copy(up);
    camera.lookAt(target);
  }
  const cinematic = new CinematicCamera();
  const residentList = createResidents(world);
  residentList.forEach(resident => scene.add(resident.group));
  const residents = new Map<NpcId, Resident>(residentList.map(resident => [resident.id, resident]));
  const gang = new Gang();
  const procession = createProcession(gang);
  scene.add(procession.group);
  const progress = new StoryProgress();
  const journey = new JourneyPersistence();
  ui.setLoadingProgress(70, () => gameText('loadingPaint'));

  // ---- capture: the WebGL buffer is not preserved, so the frame loop copies it
  // into a 2D canvas right after the ink pass renders, in the same task.
  let captureRequest: ((frame: HTMLCanvasElement) => void) | null = null;
  let groupPhoto: HTMLCanvasElement | null = null;
  try {
    const saved = localStorage.getItem(PHOTO_KEY);
    if (saved) { const image = new Image(); image.onload = () => { const c = document.createElement('canvas'); c.width = image.width; c.height = image.height; c.getContext('2d')!.drawImage(image, 0, 0); groupPhoto = c; }; image.src = saved; }
  } catch { /* no saved photo */ }

  // ---- a soft fade used to hide cutscene re-positioning
  const fadeLayer = document.createElement('div');
  fadeLayer.className = 'scene-fade';
  document.querySelector('#ui')!.append(fadeLayer);

  let phase: 'title' | 'arrival' | 'playing' = 'title';
  let conversation: Resident | undefined;
  let dialogueVoice: Voice | undefined;
  let dialogueCopy: (() => { name: string; lines: string[]; action: string }) | undefined;
  let activeGame: Minigame | null = null;
  let activeAction: Action | null = null;
  let gesture: { name: Gesture; until: number } | null = null;
  let carrying: Carry = null;
  let shotHeld = false;
  let endingShown = false;
  let time = 0;

  const host: StoryHost = {
    sound: {
      cue: (cue, at) => sound.cue(cue, at, player.renderPosition, follow.forward, player.renderNormal),
      shout: (voice, at) => sound.shout(voice, at, player.renderPosition, follow.forward, player.renderNormal),
      setGang: count => sound.setGang(count),
      sing: (call, at, reach, name) => sound.sing(call, at, reach, name),
    },
    dialogue(name, lines, voice, onDone, speaker) {
      sound.ui('open');
      // Esc skips a line of the story, it never drops what happens after it
      let done = false;
      const finish = () => { if (done) return; done = true; endConversation(); onDone(); };
      ui.showDialogue(name(), lines(), gameText('farewell'), finish, finish);
      // assigned after showDialogue: closing an older dialogue clears the previous speaker
      conversation = speaker; dialogueVoice = voice;
      if (speaker) follow.converse(speaker.position, speaker.normal, speaker.height);
      dialogueCopy = () => ({ name: name(), lines: lines(), action: gameText('farewell') });
    },
    bubble(text, anchor, seconds = 3, style: BubbleStyle = 'say', key = '') { bubbles.show(text(), anchor, seconds, style, key); },
    notice(text, seconds = 3) { ui.showNotice(text, seconds); },
    caption(text, seconds) { ui.showCaption(text, seconds); },
    minigame(game) { activeGame = game; ui.setMinigame(game); },
    minigameRoot: ui.minigameRoot,
    shot(kind, focus, facing) { if (!kind) { cinematic.release(); shotHeld = false; follow.reset(player); return; } playShot(kind, focus!, facing!); },
    flash() { ui.flash(); sound.ui('shutter'); },
    capturePhoto(done) {
      captureRequest = frame => {
        groupPhoto = frame; done(frame);
        try {
          const small = document.createElement('canvas');
          const scale = Math.min(1, 900 / frame.width);
          small.width = Math.round(frame.width * scale); small.height = Math.round(frame.height * scale);
          small.getContext('2d')!.drawImage(frame, 0, 0, small.width, small.height);
          localStorage.setItem(PHOTO_KEY, small.toDataURL('image/jpeg', 0.82));
        } catch { /* storage full: the photo still lives for this session */ }
      };
    },
    fade(seconds, middle) {
      fadeLayer.style.transitionDuration = `${seconds * 0.5}s`;
      fadeLayer.classList.add('shown');
      setTimeout(() => { middle(); requestAnimationFrame(() => fadeLayer.classList.remove('shown')); }, seconds * 500);
    },
    playerPose: () => ({ position: player.position.clone(), normal: player.normal.clone(), forward: player.forward.clone() }),
    movePlayer(anchor) {
      const normal = anchor.position.clone().normalize();
      const radius = groundRadius(world, normal, anchor.position.length());
      player.restorePose(normal.clone().multiplyScalar(radius + 0.01), anchor.forward);
      gang.record(player.position, player.normal);
    },
    playerGesture(name, seconds) { gesture = name === 'none' ? null : { name, until: time + seconds }; },
    setCarrying(item) { carrying = item; },
    fireworks(at, count) {
      for (let i = 0; i < count; i++) setTimeout(() => {
        const n = at.clone().normalize();
        const side = new Vector3(n.y, -n.x, 0).normalize().multiplyScalar((Math.random() - 0.5) * 4).add(new Vector3(0, 0, (Math.random() - 0.5) * 3));
        const ground = n.clone().add(side.multiplyScalar(1 / world.radius)).normalize().multiplyScalar(world.radius);
        fireworks.launch(ground);
        sound.cue('firework', ground, player.renderPosition, follow.forward, player.renderNormal);
      }, i * 650 + Math.random() * 300);
    },
    costume(on) {
      setCostume(player.character, on);
      for (const id of FRIENDS) { const resident = residents.get(id); if (resident) setCostume(resident.character, on); }
    },
    ending: () => playEnding(),
    cards(at) {
      if (cardSet) { scene.remove(cardSet.group); cardSet = null; }
      if (!at) return null;
      const normal = at.clone().normalize();
      const group = new Group();
      group.position.copy(normal.clone().multiplyScalar(groundRadius(world, normal, at.length()) + 0.01));
      group.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), normal));
      // the beef-ball counter: a round chopping block with a mound of beef, and the ball that bounces when it's done
      const block = new Group();
      const wood = new Mesh(new CylinderGeometry(0.2, 0.22, 0.18, 12), createToonMaterial({ color: '#a8743f' }));
      wood.position.y = 0.09;
      const meat = new Mesh(new SphereGeometry(0.13, 10, 6), createToonMaterial({ color: '#b5524a' }));
      meat.scale.set(1, 0.45, 1); meat.position.y = 0.2;
      block.add(wood, meat);
      block.position.set(-0.16, 0, 0);
      group.add(block);
      const his = new Group();
      const ball = new Mesh(new SphereGeometry(0.055, 10, 7), createToonMaterial({ color: '#8a6a58' }));
      ball.position.y = 0.055;
      his.add(ball);
      his.position.set(0.16, 0.004, 0);
      group.add(his);
      scene.add(group);
      cardSet = { group, his, flipT: -1, shakeT: -1, flipped: false };
      return {
        flip() { if (cardSet) { cardSet.flipT = 0; cardSet.flipped = !cardSet.flipped; } },
        shake() { if (cardSet) cardSet.shakeT = 0; },
        reset() { if (cardSet) { cardSet.flipped = false; cardSet.flipT = -1; cardSet.his.rotation.set(0, cardSet.his.rotation.y, 0); cardSet.his.position.y = 0.004; } },
      };
    },
  };
  let cardSet: { group: Group; his: Group; flipT: number; shakeT: number; flipped: boolean } | null = null;
  const animateCards = (dt: number) => {
    if (!cardSet) return;
    const c = cardSet;
    if (c.flipT >= 0) {
      c.flipT = Math.min(1, c.flipT + dt / 0.45);
      const t = c.flipT;
      c.his.position.y = 0.004 + Math.sin(t * Math.PI) * 0.22;
      c.his.rotation.x = (c.flipped ? 0 : Math.PI) + Math.PI * t * (c.flipped ? 1 : -1);
      if (t >= 1) c.flipT = -1;
    }
    if (c.shakeT >= 0) {
      c.shakeT = Math.min(1, c.shakeT + dt / 0.4);
      c.his.position.y = 0.004 + Math.sin(c.shakeT * Math.PI) * 0.06;
      c.his.rotation.z = Math.sin(c.shakeT * Math.PI * 4) * 0.15 * (1 - c.shakeT);
      if (c.shakeT >= 1) c.shakeT = -1;
    }
  };

  const director = new StoryDirector(world, residents, gang, progress, host);

  function endConversation() {
    conversation = undefined; dialogueVoice = undefined; follow.endConversation();
  }
  ui.onDialogueClose = canceled => { dialogueCopy = undefined; if (canceled) endConversation(); };
  ui.onDialogueLine = () => sound.ui('paper');

  // ---- framed shots for the scripted moments
  /** A held shot must see its subject: if a wall or roof sits between `look` and `eye`,
   * swing the camera around the subject (and a little higher) until the line is clear. */
  const shotRay = new Raycaster();
  function clearEye(look: Vector3, eye: Vector3, up: Vector3): Vector3 {
    const offset = eye.clone().sub(look);
    const blocked = (candidate: Vector3) => {
      const toward = candidate.clone().sub(look);
      const distance = toward.length();
      shotRay.set(look, toward.normalize());
      shotRay.far = distance;
      return shotRay.intersectObjects(world.colliderMeshes, false).length > 0;
    };
    if (!blocked(eye)) return eye;
    for (const lift of [1, 1.35, 1.7]) {
      for (const turn of [0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
        const candidate = look.clone().add(offset.clone().applyAxisAngle(up, turn)).addScaledVector(up, (lift - 1) * offset.length() * 0.6);
        if (!blocked(candidate)) return candidate;
      }
    }
    return eye;
  }

  function playShot(kind: Shot, focus: Vector3, facing: Vector3) {
    const up = focus.clone().normalize();
    const f = sphereTangent(up, facing);
    const side = new Vector3().crossVectors(up, f).normalize();
    let eye: Vector3, look: Vector3;
    switch (kind) {
      case 'cards': {
        const mid = focus.clone().lerp(player.position, 0.5);
        eye = mid.clone().addScaledVector(side, 2.9).addScaledVector(up, 1.7);
        look = mid.clone().addScaledVector(up, 0.45);
        break;
      }
      case 'rope': eye = focus.clone().addScaledVector(f, 3.3).addScaledVector(side, -0.9).addScaledVector(up, 1.3); look = focus.clone().addScaledVector(up, 0.35); break;
      case 'stack': eye = focus.clone().addScaledVector(f, -3.8).addScaledVector(side, 1.2).addScaledVector(up, 0.6); look = focus.clone().addScaledVector(up, 0.2); break;
      case 'photo': eye = focus.clone().addScaledVector(f, 2.7).addScaledVector(up, 0.35); look = focus.clone().addScaledVector(up, 0.1); break;
      case 'intro': eye = focus.clone().addScaledVector(f, -2.6).addScaledVector(side, 0.9).addScaledVector(up, 0.9); look = focus.clone().addScaledVector(f, 3.0).addScaledVector(up, 2.4); break;
      case 'tree': eye = focus.clone().addScaledVector(f, -2.6).addScaledVector(up, 0.9); look = focus.clone().addScaledVector(f, 0.6); break;
      default: eye = focus.clone().addScaledVector(f, 3).addScaledVector(up, 1.5); look = focus.clone();
    }
    eye = clearEye(look, eye, up);
    shotHeld = true;
    cinematic.play(camera, [{ direction: eye.clone().normalize(), radius: eye.length(), look, up }], [0.9]);
  }

  // ---- the end of the day
  function playEnding() {
    host.fade(1.2, () => {
      player.group.visible = false;
      const home = world.anchors.spots.home_door;
      const north = new Vector3(0, 1, 0);
      const over = home.normal.clone().addScaledVector(home.forward, 0.5).normalize();
      const around = over.clone().applyAxisAngle(north, 0.7).addScaledVector(north, 0.2).normalize();
      cinematic.play(camera, [
        { direction: over, radius: world.radius + 9, look: home.position.clone(), up: home.normal.clone() },
        { direction: around, radius: world.radius * 3.0, look: new Vector3(), up: sphereTangent(around, north) },
      ], [0.1, 7]);
      shotHeld = true;
    });
    setTimeout(() => ui.showCaption(() => storyText('end.sub'), 5), 2500);
    setTimeout(() => showEssay(), 8500);
  }

  // the player's own line at the foot of the letter, written on the end card
  let postscript = '';
  function essayCanvas(): HTMLCanvasElement {
    return composeEssay({
      title: storyText('essay.title'), byline: storyText('essay.class'), paragraphs: director.essay(),
      teacher: storyText('essay.teacher'), read: storyText('essay.read'), date: storyText('essay.date'),
      photo: groupPhoto, caption: storyText('photo.caption'), postscript,
    });
  }
  const chapterEnd = {
    onPostcard: () => {},
    onContinue: () => {
      director.release();
      cinematic.release(); shotHeld = false; player.group.visible = true;
      follow.reset(player); follow.arrive(1.5);
    },
    onRestart: () => restartGame(),
    onSaveEssay: () => { void savePostcard(essayCanvas(), 'chaoshan-letter.png', storyText('essay.title')); },
    onPostscript: (text: string) => { postscript = text.slice(0, 64); if (postscript.trim() && !postscriptDone) { postscriptDone = true; checkBadges(); } return essayCanvas(); },
    onSavePhoto: () => { if (groupPhoto) void ui.showPostcard(groupPhoto, { title: storyText('end.title'), date: STAMP_TEXT, caption: storyText('photo.caption') }); },
  };
  function showEssay() {
    endingShown = true;
    ui.showChapterEnd(chapterEnd, essayCanvas());
  }
  function restartGame() {
    progress.restart(); journey.restart();
    try { localStorage.removeItem(PHOTO_KEY); } catch { /* ignore */ }
    location.reload();
  }

  // ---- a clip to post (R): the frames and the game's sound, at most 15 seconds
  let clip: ClipRecorder | null = null;
  async function finishClip() {
    const recording = clip;
    clip = null;
    ui.setRecording(false);
    if (!recording) return;
    const result = await recording.stop();
    sound.untapRecording();
    if (!result) return;
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    const saved = await saveClip(result.blob, `chaoshan-${stamp}.${result.extension}`, storyText('end.title'));
    if (saved) { clipDone = true; progress.flag('clip.saved'); checkBadges(); }
    if (saved === 'downloaded') ui.showNotice(() => uiCopy('recordSaved'), 4);
    else if (saved === 'shared') ui.showNotice(() => uiCopy('recordShared'), 3);
  }
  ui.onRecord = () => {
    if (clip) { void finishClip(); return; }
    clip = canRecordClips() ? startClip({ width: renderer.domElement.width, height: renderer.domElement.height, audio: sound.tapForRecording(), stamp: '潮汕小星球 · chaoshan.ynot.games' }) : null;
    if (!clip) { sound.untapRecording(); ui.showNotice(() => uiCopy('recordUnsupported'), 4); return; }
    ui.setRecording(true, 0);
    ui.showNotice(() => uiCopy('recordStarted'), 3);
  };

  // ---- free photos (F)
  ui.onPhoto = () => {
    captureRequest = frame => {
      void ui.showPostcard(frame, { title: storyText('end.title'), date: STAMP_TEXT, caption: storyText('photo.caption') });
    };
    ui.flash(); sound.ui('shutter');
  };

  // ---- collection book: world pickups, badges, places walked into
  const collectibles = new Collectibles(scene, { collision: player.physics.collision, sampleRadius: normal => world.sampleRadius(normal), isWater: point => world.isWater(point) }, world.radius, id => progress.hasThing(id));
  let toastFree = 0;
  /** Collection toasts wait for each other so one never covers another before it was read. */
  function toast(text: () => string) {
    const now = performance.now(), wait = Math.max(0, toastFree - now);
    toastFree = now + wait + 3300;
    if (wait <= 0) ui.showNotice(text, 3.2); else setTimeout(() => ui.showNotice(text, 3.2), wait);
  }
  const districtDirs = DISTRICTS.map(district => ({ id: district.id, normal: dir(district.lat, district.lon), cos: Math.cos(district.extent * Math.PI / 180) }));
  let nightSteps = 0, postscriptDone = false, clipDone = false, lastNight: Vector3 | null = null, visitElapsed = 0;
  function checkBadges(): void {
    const earned = earnedBadges({
      flags: flag => progress.has(flag), recruited: progress.recruited.length, things: progress.things.length,
      visited: progress.visited.length, districts: DISTRICTS.length, badges: progress.badges,
      nightSteps, postscript: postscriptDone, clip: clipDone || progress.has('clip.saved'),
    });
    for (const id of earned) {
      if (!progress.earn(id)) continue;
      const def = BADGES.find(item => item.id === id)!;
      sound.ui('start');
      toast(() => book('badgeEarned', { name: pick(def.name) }));
    }
  }
  collectibles.onFound = (thing: ThingDef) => {
    if (!progress.collect(thing.id)) return;
    sound.ui('open');
    toast(() => book('thingFound', { name: pick(thing.name) }));
    checkBadges();
    refreshHud();
  };
  ui.onBookSeen = keys => { progress.markSeen(keys); refreshHud(); };
  function trackPlaces(dt: number): void {
    visitElapsed += dt;
    if (visitElapsed < 0.5) return;
    visitElapsed = 0;
    for (const district of districtDirs) if (player.normal.dot(district.normal) > district.cos && progress.visit(district.id)) checkBadges();
    if (director.phase === 'done') {
      if (lastNight) nightSteps += Math.min(8, lastNight.distanceTo(player.position));
      lastNight = player.position.clone();
      if (nightSteps >= 24) checkBadges();
    }
  }

  director.restore();
  director.onChange = () => { refreshHud(); savePose(); };
  // every Teochew word shown in a chip goes into the handbook's word list
  onTeochewWord(word => { if (!progress.has(`word.${word.han}|${word.rom}`)) { progress.flag(`word.${word.han}|${word.rom}`); refreshHud(); } });

  const lighting = createPlanetLighting(scene, sunlight);
  const shadows = createPlanetShadows(renderer, scene, sunlight);
  const inkRenderer = await createInkRenderer(renderer, scene, camera);
  // the river is the only water: its depth prepass only matters when it can be on screen
  inkRenderer.setWaterWanted(() => camera.position.length() > PLANET_RADIUS + 10 || riverDistance(camera.position.clone().normalize()) < 13.5);
  const initialSunForward = player.forward.clone();
  const quality = new AdaptiveQuality(maximumDPR, maximumDPR, recordingDPR || Math.min(.75, maximumDPR));
  ui.setSavedProgress(progress.hasProgress, progress.recruited.length);

  function refreshHud() {
    const objective = director.objective(player.position);
    ui.setObjective(objective.title, objective.detail);
    ui.setJournal(director.journal());
    checkBadges();
    const owner = (id: typeof FOODS[number]) => foodOwner(id);
    ui.setHandbook({
      foods: FOODS.map(id => {
        const who = owner(id);
        return { id, name: storyText(`food.${id}` as StoryKey), image: `${import.meta.env.BASE_URL}cards/${id}.webp`, got: progress.has(`ate.${id}`),
          memory: pick(FOOD_MEMORY[id]), isNew: progress.has(`ate.${id}`) && !progress.isSeen(`food:${id}`), audible: true,
          hint: who ? `${storyText(`place.${foodDistrict(id)}` as StoryKey)} · ${book('foodHint', { who: storyText(`name.${who}` as StoryKey) })}` : book('foodHintHome') };
      }),
      things: THINGS.map(thing => ({ id: thing.id, name: pick(thing.name), image: `${import.meta.env.BASE_URL}cards/${thing.id}.webp`, got: progress.hasThing(thing.id),
        memory: pick(thing.memory), isNew: progress.hasThing(thing.id) && !progress.isSeen(`thing:${thing.id}`),
        hint: `${storyText(`place.${thing.district}` as StoryKey)} · ${pick(thing.hint)}` })),
      badges: BADGES.map(badge => ({ id: badge.id, name: pick(badge.name), got: progress.hasBadge(badge.id), hidden: !!badge.hidden,
        how: progress.hasBadge(badge.id) && badge.secret ? pick(badge.secret) : pick(badge.how), isNew: progress.hasBadge(badge.id) && !progress.isSeen(`badge:${badge.id}`) })),
      words: progress.flagList.filter(flag => flag.startsWith('word.')).map(flag => { const [han, rom] = flag.slice(5).split('|'); return { han, rom }; }),
    });
    ui.setGang(gang.ids.map(id => ({ id, name: storyText(`name.${id}`), color: FRIEND_COLORS[id as FriendId], initial: (getLanguage() === 'zh' ? Array.from(storyText(`name.${id}`)).slice(-1)[0] : storyText(`name.${id}`)[0]) ?? '·' })));
    const quiet = ui.blocked || cinematic.active || director.busyNow;
    for (const resident of residentList) resident.marker.visible = !quiet && resident.present && director.hasNews(resident.id);
  }
  subscribeLanguage(() => {
    refreshHud();
    const copy = dialogueCopy?.();
    if (copy && ui.dialogueOpen) ui.refreshDialogue(copy.name, copy.lines, copy.action);
  });

  function savePose() {
    if (phase === 'title' || !player.grounded) return;
    // inside granny's full-size house the game resumes on her doorstep
    const home = homeInterior();
    if (home?.inside(player.position)) { journey.savePose(home.exit.position.toArray(), home.exit.forward.toArray()); return; }
    journey.savePose(player.position.toArray(), player.forward.toArray());
  }

  // ---- granny's house: its doorway on the planet cuts to the full-size house out in space, and back
  let homeCutting = false;
  const homeFade = document.createElement('div');
  homeFade.className = 'home-fade';
  document.body.appendChild(homeFade);
  function homeCut(go: () => void) {
    if (homeCutting) return;
    homeCutting = true;
    homeFade.classList.add('is-on');
    setTimeout(() => {
      go();
      setTimeout(() => { homeFade.classList.remove('is-on'); homeCutting = false; }, 120);
    }, 320);
  }
  function placeAt(position: Vector3, forward: Vector3, inside: boolean) {
    player.restorePose(position, forward);
    follow.setInterior(inside, undefined, true);
    follow.reset(player);
    sky.reset(player.renderNormal, player.renderForward);
    lighting.update(player.renderPosition, player.renderNormal, follow.forward, 10);
  }
  function leaveHomeNow() {
    const home = homeInterior();
    if (home?.inside(player.position)) placeAt(home.exit.position, home.exit.forward, false);
  }
  function resetPlayer(restore: boolean) {
    player.reset(world.spawnNormal);
    const spawn = world.anchors.spawn;
    const deck = player.physics.collision.supportAt(spawn.normal.clone().multiplyScalar(world.radius + 6), spawn.normal, 10);
    if (deck && deck.normal.dot(spawn.normal) > .7) player.restorePose(deck.point.clone().addScaledVector(spawn.normal, .02), spawn.forward);
    player.forward.copy(spawn.forward);
    if (restore && director.phase !== 'intro') {
      const saved = journey.pose;
      if (saved) {
        const position = new Vector3().fromArray(saved.position), heading = new Vector3().fromArray(saved.forward);
        if (position.length() > 8 && position.length() < 36 && heading.lengthSq() > .01) {
          const normal = position.clone().normalize();
          const support = player.physics.collision.supportAt(position.clone().addScaledVector(normal, .15), normal, .35);
          if (support && player.physics.collision.penetration(position, normal, player.height, player.physics.radius) < .03) player.restorePose(position, heading);
        }
      }
    }
    gang.reset(player.position, player.normal, player.forward);
    director.restore();
    follow.reset(player);
    sky.reset(player.renderNormal, player.renderForward);
    lighting.reset(player.renderPosition, player.renderNormal, initialSunForward);
  }

  function start() {
    phase = 'arrival';
    camera.clearViewOffset();
    resetPlayer(true); ui.setStarted(); ui.setTransition(true);
    follow.arrive(); world.setView(player.renderPosition); sound.start(); sound.ui('start'); void sound.preloadSamples();
    if (!(progress.persistenceAvailable && journey.persistenceAvailable)) ui.showNotice(() => gameText('saveUnavailable'), 6);
    else if (progress.invalidSave) ui.showNotice(() => gameText('invalidSave'), 6);
    refreshHud();
  }
  ui.onStart = () => start();
  ui.onRestart = () => restartGame();
  ui.onInteract = () => {
    if (phase !== 'playing' || ui.blocked || !activeAction || activeAction.disabled) {
      if (activeAction?.disabled) { sound.ui('close'); ui.showNotice(() => activeAction?.action ?? '', 2); }
      return;
    }
    const action = activeAction;
    activeAction = null;
    action.run();
    refreshHud();
  };

  // ---- planet overview (M): the whole globe to turn by hand, and a jump to any place
  const overview = new OverviewCamera();
  let overviewState: 'closed' | 'opening' | 'open' | 'travelling' | 'closing' = 'closed';
  let overviewTagsElapsed = 0;
  let pin: Arrival | null = null;
  const followPose: CameraPose = { position: new Vector3(), quaternion: new Quaternion() };
  const standProbe: StandProbe = { collision: player.physics.collision, sampleRadius: normal => world.sampleRadius(normal), isWater: point => world.isWater(point) };
  const arrivals = new Map<DistrictId, Arrival | null>();
  const arrivalFor = (id: DistrictId) => {
    if (!arrivals.has(id)) arrivals.set(id, placeArrival(standProbe, world.anchors, id, world.radius));
    return arrivals.get(id) ?? null;
  };
  const placeLabels = DISTRICTS.map(district => {
    const normal = labelNormal(world.anchors, district.id);
    return { id: district.id, normal, position: normal.clone().multiplyScalar(world.sampleRadius(normal) + 0.25) };
  });
  const overviewRefusalNow = () => overviewRefusal({
    phase, storyPhase: director.phase, blocked: ui.blocked, busy: director.busyNow,
    cinematic: cinematic.active || (shotHeld && director.phase !== 'calls' && director.phase !== 'done'),
    ending: shotHeld && (director.phase === 'calls' || director.phase === 'done'),
  });
  const overviewDistance = () => camera.aspect < .8 ? OVERVIEW_DISTANCE.max : OVERVIEW_DISTANCE.start;
  const markerTags = (): { tag: OverviewTag; position: Vector3; normal: Vector3 }[] => {
    const out: { tag: OverviewTag; position: Vector3; normal: Vector3 }[] = [];
    if (ui.overview.tab === 'places') {
      for (const label of placeLabels) out.push({ tag: { key: label.id, kind: 'place', text: storyText(`place.${label.id}` as StoryKey) }, position: label.position, normal: label.normal });
      if (director.phase !== 'gather') {
        const objective = director.objective(player.position);
        if (objective.target && objective.targetName) out.push({ tag: { key: 'goal', kind: 'goal', text: objective.targetName, initial: '★' }, position: objective.target.clone(), normal: objective.target.clone().normalize() });
      }
    } else {
      for (const resident of residentList) {
        if (resident.id === 'dog' || !resident.present || gang.ids.includes(resident.id as FriendId)) continue;
        const name = storyText(`name.${resident.id}` as StoryKey);
        out.push({ tag: { key: `person:${resident.id}`, kind: 'person', text: name }, position: resident.position.clone().addScaledVector(resident.normal, resident.height * 0.6), normal: resident.normal.clone() });
      }
    }
    out.push({ tag: { key: 'you', kind: 'you', text: uiCopy('planetYou') }, position: player.renderPosition.clone().addScaledVector(player.renderNormal, 0.3), normal: player.renderNormal });
    if (pin) out.push({ tag: { key: 'pin', kind: 'pin', text: uiCopy('planetHere') }, position: pin.position.clone(), normal: pin.position.clone().normalize() });
    return out;
  };
  let overviewMarkers = [] as ReturnType<typeof markerTags>;
  const placeRows = (): PlaceRow[] => {
    const stats = placeStats(DISTRICTS.map(item => item.id), id => progress.hasThing(id), id => progress.has(`ate.${id}`));
    return placeLabels.map(label => ({ key: label.id, text: storyText(`place.${label.id}` as StoryKey), icon: placeIcon(label.id), things: stats[label.id].things, foods: stats[label.id].foods }));
  };
  const peopleRows = (): PeopleRow[] => residentList.filter(r => r.id !== 'dog' && (r.present || gang.ids.includes(r.id as FriendId))).map(r => {
    const name = storyText(`name.${r.id}` as StoryKey);
    const nearest = placeLabels.reduce((best, label) => label.normal.dot(r.normal) > best.normal.dot(r.normal) ? label : best);
    return { key: `person:${r.id}`, text: name, location: storyText(`place.${nearest.id}` as StoryKey), color: FRIEND_COLORS[r.id as FriendId] ?? '#a56a4b', initial: (getLanguage() === 'zh' ? Array.from(name).slice(-1)[0] : name[0]) ?? '·', disabled: gang.ids.includes(r.id as FriendId) };
  });
  const refreshOverviewTags = () => { overviewMarkers = markerTags(); ui.overview.setTags(overviewMarkers.map(item => item.tag)); if (ui.overview.tab === 'places') ui.overview.setPlaces(placeRows()); else ui.overview.setPeople(peopleRows()); };
  ui.overview.onTab = refreshOverviewTags;
  function openOverview() {
    leaveHomeNow();
    const refusal = overviewRefusalNow();
    if (refusal) {
      sound.ui('close');
      ui.showNotice(() => uiCopy(refusal === 'notYet' ? 'planetNotYet' : refusal === 'ending' ? 'planetEnding' : 'planetBusy'), 2.5);
      return;
    }
    pin = null;
    ui.setOverview(true);
    sound.ui('open');
    refreshHud();
    refreshOverviewTags();
    overviewState = 'opening';
    overview.flyToGlobe(camera, player.renderNormal, overviewDistance(), 0.85, () => { overviewState = 'open'; });
  }
  /** Fly back down to the follow camera (which keeps tracking the player while we fly). */
  function landOverview(duration: number) {
    overviewState = 'closing';
    overview.fly(camera, () => followPose, duration, () => { overviewState = 'closed'; ui.setOverview(false); refreshHud(); });
  }
  function closeOverview() {
    if (overviewState !== 'open' && overviewState !== 'opening') return;
    overview.cancel();
    sound.ui('close');
    landOverview(0.85);
  }
  function teleport(arrival: Arrival) {
    player.restorePose(arrival.position, arrival.forward);
    gang.reset(player.position, player.normal, player.forward);
    follow.reset(player);
    sky.reset(player.renderNormal, player.renderForward);
    // carry the sun's own frame across the jump at once instead of letting it swing over a second
    lighting.update(player.renderPosition, player.renderNormal, follow.forward, 10);
    pin = null;
    savePose();
  }
  function travel(key: string) {
    if (overviewState !== 'open') return;
    let arrival: Arrival | null = null;
    if (key.startsWith('person:')) {
      const person = residents.get(key.slice(7) as NpcId);
      if (person?.present && !gang.ids.includes(person.id as FriendId)) {
        const target = stepAcross(person.normal, sphereTangent(person.normal, person.forward), 1.5, world.radius);
        const position = nearestStand(standProbe, target, world.radius, 1.4);
        if (position) arrival = { position, forward: sphereTangent(position.clone().normalize(), person.position.clone().sub(position)) };
      }
    } else arrival = key === 'pin' ? pin : arrivalFor(key as DistrictId);
    if (!arrival) { ui.showNotice(() => uiCopy('planetNoGround'), 2.5); return; }
    sound.ui('start');
    ui.overview.select(null);
    overviewState = 'travelling';
    overview.flyToGlobe(camera, arrival.position.clone().normalize(), OVERVIEW_DISTANCE.min + 2, 0.8, () => {
      teleport(arrival);
      landOverview(1.0);
    });
  }
  ui.onOverview = want => {
    if (want === 'close' || overviewState === 'open' || overviewState === 'opening') closeOverview();
    else if (overviewState === 'closed') openOverview();
  };
  ui.overview.onGo = key => travel(key);
  // picking a place in the list turns the globe to it (the tag lights up there)
  ui.overview.onPick = key => {
    const label = overviewMarkers.find(item => item.tag.key === key);
    if (!label || overviewState !== 'open') return;
    overview.flyToGlobe(camera, label.normal, Math.min(overview.distance, OVERVIEW_DISTANCE.start), 0.7);
  };
  const overviewRay = new Raycaster();
  overviewRay.firstHitOnly = true;
  function tapGround(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    overviewRay.setFromCamera(new Vector2((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1), camera);
    const hit = overviewRay.intersectObject(player.physics.collision.mesh, false)[0];
    if (!hit) { ui.overview.select(null); return; }
    const standing = nearestStand(standProbe, hit.point.clone().normalize(), world.radius, 1.4);
    if (!standing) { pin = null; refreshOverviewTags(); ui.showNotice(() => uiCopy('planetNoGround'), 2.5); sound.ui('close'); return; }
    const normal = standing.clone().normalize();
    pin = { position: standing, forward: sphereTangent(normal, new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)) };
    refreshOverviewTags();
    ui.overview.select('pin');
    sound.ui('paper');
  }
  function overviewFrame(dt: number) {
    // the world below holds still; the player only settles physically (after a jump)
    player.update(dt, noInput, follow.forward);
    if (player.grounded) gang.record(player.position, player.normal);
    gang.update(dt, (normal, near) => groundRadius(world, normal, near));
    if (overviewState === 'closing') {
      follow.update(dt, player, world);
      followPose.position.copy(camera.position); followPose.quaternion.copy(camera.quaternion);
    }
    overview.update(dt, camera);
    overviewTagsElapsed += dt;
    if (overviewTagsElapsed > 0.5) { overviewTagsElapsed = 0; refreshOverviewTags(); }
    const width = worldHost.clientWidth, height = worldHost.clientHeight;
    camera.updateMatrixWorld();
    for (const item of overviewMarkers) {
      const position = item.tag.key === 'you' ? player.renderPosition.clone().addScaledVector(player.renderNormal, 0.3) : item.position;
      ui.overview.place(item.tag.key, position, overviewState === 'closing' ? 0 : labelFade(item.normal, camera.position), camera, width, height);
    }
    sound.update({ dt, moving: 0, grounded: true, sprinting: false, water: false, active: false });
  }

  // ---- camera drag and zoom
  let dragging = false, pointerX = 0, pointerY = 0;
  // Globe drags may start on the canvas or on a paper tag (a short press on a tag stays a click).
  const overviewPointers = new Map<number, { x: number; y: number; onGround: boolean }>();
  let overviewDrag = 0, pinch = 0;
  const pressOverview = (event: PointerEvent, onGround: boolean) => {
    if (!ui.inOverview || overviewState !== 'open') return;
    if ((event.target as Element | null)?.closest?.('.overview-places')) return;
    overviewPointers.set(event.pointerId, { x: event.clientX, y: event.clientY, onGround });
    if (onGround) renderer.domElement.setPointerCapture(event.pointerId);
    if (overviewPointers.size === 1) overviewDrag = 0;
    if (overviewPointers.size === 2) { const [a, b] = [...overviewPointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); overviewDrag = 99; }
  };
  ui.overview.root.addEventListener('pointerdown', event => pressOverview(event, false), { capture: true });
  ui.overview.dragged = () => overviewDrag >= 7;
  addEventListener('pointermove', event => {
    const held = overviewPointers.get(event.pointerId);
    if (!held) return;
    if (overviewPointers.size === 1) {
      const dx = event.clientX - held.x, dy = event.clientY - held.y;
      overview.drag(dx, dy, worldHost.clientHeight);
      overviewDrag += Math.hypot(dx, dy);
    }
    held.x = event.clientX; held.y = event.clientY;
    if (overviewPointers.size === 2) {
      const [a, b] = [...overviewPointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 10 && distance > 10) overview.zoom(pinch / distance);
      pinch = distance;
    }
  });
  const releaseOverview = (event: PointerEvent, tap: boolean) => {
    const held = overviewPointers.get(event.pointerId);
    if (!held) return;
    if (tap && held.onGround && overviewPointers.size === 1 && overviewDrag < 7 && overviewState === 'open') tapGround(event.clientX, event.clientY);
    overviewPointers.delete(event.pointerId);
    if (overviewPointers.size) overviewDrag = 99;
  };
  addEventListener('pointerup', event => releaseOverview(event, true));
  addEventListener('pointercancel', event => releaseOverview(event, false));
  renderer.domElement.addEventListener('pointerdown', event => {
    if (ui.inOverview) { pressOverview(event, true); return; }
    if (phase === 'title' || ui.blocked || cinematic.active) return;
    dragging = true; pointerX = event.clientX; pointerY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (!dragging || ui.blocked) return;
    follow.orbit(event.clientX - pointerX, event.clientY - pointerY); pointerX = event.clientX; pointerY = event.clientY;
  });
  const release = () => { dragging = false; };
  renderer.domElement.addEventListener('pointerup', release);
  renderer.domElement.addEventListener('pointercancel', release);
  addEventListener('blur', () => { release(); overviewPointers.clear(); });
  renderer.domElement.addEventListener('wheel', event => {
    event.preventDefault();
    if (ui.inOverview) overview.zoom(Math.exp(event.deltaY * 0.0012));
    else if (phase !== 'title' && !ui.blocked) follow.zoom(event.deltaY);
  }, { passive: false });
  renderer.domElement.addEventListener('contextmenu', event => event.preventDefault());
  const worldHost = document.querySelector<HTMLElement>('#world')!;
  const resize = () => {
    const width = Math.max(1, worldHost.clientWidth), height = Math.max(1, worldHost.clientHeight);
    camera.aspect = width / height;
    camera.fov = camera.aspect >= 1 ? 50 : Math.min(76, 50 / Math.pow(camera.aspect, .55));
    camera.updateProjectionMatrix(); renderer.setSize(width, height); inkRenderer.resize(width, height);
  };
  new ResizeObserver(resize).observe(worldHost); addEventListener('resize', resize); resize();

  // ---- title: the afternoon planet turning slowly, the block toward the camera
  const titleNormal = dir(14, 4);
  const titleTangent = sphereTangent(titleNormal, new Vector3(1, 0, 0));
  const titleCamera = () => {
    const width = worldHost.clientWidth, height = worldHost.clientHeight;
    if (camera.aspect >= 1 && width > 760) camera.setViewOffset(width, height, -Math.min(width * .16, 240), 0, width, height);
    else if (camera.view?.enabled) camera.clearViewOffset();
    const direction = titleNormal.clone().addScaledVector(titleTangent, -.2).normalize().applyAxisAngle(new Vector3(0, 1, 0), Math.sin(time * .07) * .35);
    camera.position.copy(direction).multiplyScalar(world.radius * (camera.aspect < .8 ? 4.3 : camera.aspect >= 1 && width > 760 ? Math.max(3.4, 3.8 + (1.6 - camera.aspect) * 2.6) : 3.1));
    camera.up.copy(new Vector3(0, 1, 0).projectOnPlane(direction).normalize()); camera.lookAt(0, camera.aspect < .8 ? -2.5 : 0, 0);
  };

  titleCamera(); world.update(0, 1); world.setTime(0.02);
  scene.updateMatrixWorld(true);
  shadows.refresh();
  inkRenderer.refresh();
  await renderer.compileAsync(scene, camera);
  inkRenderer.render(0);
  renderer.getContext().finish();
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  ui.setLoadingProgress(100); ui.setLoading(() => gameText('ready'), true);
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); savePose(); endConversation(); sound.setPaused(true);
    ui.showError(() => gameText('contextLost'), () => location.reload());
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
  addEventListener('pagehide', () => savePose());

  let freeHour: number | null = null, debugHour: number | null = null;
  if (import.meta.env.DEV) {
    // Debug-only helpers for screenshots. Never count them as gameplay evidence.
    (window as unknown as { __debug: unknown }).__debug = {
      /** Visible triangles per mesh-name prefix (what a frame spends its triangles on). */
      sceneStats() {
        const out: Record<string, number> = {};
        scene.traverseVisible(o => {
          const m = o as Mesh;
          if (!m.isMesh || !m.geometry) return;
          const g = m.geometry, n = (g.index ? g.index.count : g.getAttribute('position')?.count ?? 0) / 3;
          const key = (m.name || m.parent?.name || 'unnamed').split(':')[0];
          out[key] = (out[key] ?? 0) + Math.round(n * ((m as unknown as { count?: number }).count ?? 1));
        });
        return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 25);
      },
      collect: {
        list: () => collectibles.describe(),
        pick: (id: string) => { const spot = collectibles.find(id); if (spot) collectibles.onFound(spot.thing); },
        badges: () => ({ earned: [...progress.badges], all: BADGE_IDS, visited: [...progress.visited], nightSteps }),
        at: (id: string, back = 1.2) => { const spot = collectibles.find(id); if (!spot) return; const n = spot.normal; const p = spot.position;
          const lat = Math.asin(n.y) * 180 / Math.PI, lon = Math.atan2(n.x, n.z) * 180 / Math.PI;
          const side = new Vector3().crossVectors(n, new Vector3(0, 1, 0)).normalize().multiplyScalar(back);
          const from = p.clone().add(side).normalize();
          (window as unknown as { __debug: { teleport(a: number, b: number, c?: number, d?: number): void } }).__debug.teleport(Math.asin(from.y) * 180 / Math.PI, Math.atan2(from.x, from.z) * 180 / Math.PI, lat, lon); },
      },
      fireworks: (count = 3, lat?: number, lon?: number) => host.fireworks?.(lat === undefined ? player.position.clone().addScaledVector(follow.forward, 7) : dir(lat, lon!).multiplyScalar(world.radius), count),
      /** Drop any held cinematic shot (the intro holds the camera at the start). */
      release() { cinematic.release(); shotHeld = false; },
      teleport(lat: number, lon: number, faceLat?: number, faceLon?: number) {
        cinematic.release(); shotHeld = false;
        const normal = dir(lat, lon);
        player.reset(normal);
        if (faceLat !== undefined && faceLon !== undefined) player.forward.copy(sphereTangent(player.normal, dir(faceLat, faceLon).sub(normal)));
        gang.reset(player.position, player.normal, player.forward);
        follow.reset(player); sky.reset(player.renderNormal, player.renderForward);
      },
      goto(id: string, back = 0.9) {
        const spot = (world.anchors.spots as Record<string, { position: Vector3; normal: Vector3; forward: Vector3 }>)[id];
        const npc = residents.get(id as NpcId);
        const anchor = spot ?? (npc ? { position: npc.position, normal: npc.normal, forward: npc.forward } : null);
        if (!anchor) return;
        cinematic.release(); shotHeld = false;
        // spots: stand behind them facing in; people: stand in front of them facing them
        const sign = spot ? -1 : 1;
        const at = anchor.position.clone().addScaledVector(anchor.forward, sign * Number(back)).normalize();
        player.reset(at);
        player.restorePose(at.clone().multiplyScalar(groundRadius(world, at, anchor.position.length()) + 0.02), anchor.forward.clone().multiplyScalar(sign));
        gang.reset(player.position, player.normal, player.forward);
        follow.reset(player); sky.reset(player.renderNormal, player.renderForward);
      },
      /** Jump to a district's overview arrival point (visual check of the arrival only). */
      arrive(id: DistrictId) { const arrival = arrivalFor(id); if (arrival) teleport(arrival); },
      /** Stand in granny's full-size house at local (x, z) (x east, z out of the front; the hall is near z −8), turned `yaw` degrees from facing in (visual only). */
      homeAt(x: number, z: number, yaw = 0) {
        const home = homeInterior();
        if (!home) return;
        cinematic.release(); shotHeld = false;
        const up = home.entry.position.clone().normalize();
        placeAt(home.point(x, 0.5, z), home.entry.forward.clone().applyAxisAngle(up, yaw * Math.PI / 180), true);
      },
      /** Player and camera in the full-size house's local frame (x east, y up, z out of the front). */
      homeWhere() {
        const home = homeInterior();
        if (!home) return null;
        const o = home.point(0, 0, 0), ex = home.point(1, 0, 0).sub(o), ey = home.point(0, 1, 0).sub(o), ez = home.point(0, 0, 1).sub(o);
        const local = (p: Vector3) => { const d = p.clone().sub(o); return [d.dot(ex), d.dot(ey), d.dot(ez)].map(v => +v.toFixed(2)); };
        return { player: local(player.position), camera: local(camera.position) };
      },
      recruit(id: FriendId) { progress.flag('intro'); progress.recruit(id); gang.join(id, residents.get(id)!); refreshHud(); },
      day(value: number) { director.dayOverride = value < 0 ? null : value; debugHour = null; },
      hour(value: number) { debugHour = Number.isFinite(value) ? ((value % 24) + 24) % 24 : null; },
      orbit(dx: number, dy: number) { follow.orbit(dx, dy); },
      zoom(delta: number) { follow.zoom(delta); },
      ui, sound, follow, camera, player, world, director, gang, residents, progress, overview,
    };
  }

  const ambientDayColor = new Color('#fff5df'), ambientNightColor = new Color('#aabddd');
  const sunDayColor = new Color('#fff0d5'), sunNightColor = new Color('#9bb3df');
  let lastTime = performance.now();
  let saveElapsed = 0, hudElapsed = 0, fireworkClock = 4;
  let frames = 0, frameSeconds = 0, fps = 0, lastEvidence = 0;
  const towardTarget = new Vector3();
  const noInput = { x: 0, y: 0, sprint: false, jump: false };
  function frame(now: number) {
    if (renderer.getContext().isContextLost()) { lastTime = now; requestAnimationFrame(frame); return; }
    const rawDt = Math.max(0, (now - lastTime) / 1000), dt = Math.min(rawDt, .075); lastTime = now;
    if (document.hidden) { requestAnimationFrame(frame); return; }
    time += dt;
    setSkinView(camera);
    const day = director.day;
    if (director.phase === 'done' && phase !== 'title') freeHour = ((freeHour ?? 21) + dt / 35) % 24;
    else freeHour = null;
    const hour = debugHour ?? freeHour ?? (9 + day * 12);
    const nightLevel = Math.max(1 - smoothstep(5.3, 6.7, hour), smoothstep(18.5, 20, hour));
    // Existing sound and glow hooks expect the story's 0..1 scale.
    const environmentDay = 0.5 + nightLevel * 0.5;
    lighting.setHour(hour);
    if (phase !== 'title') {
      ambientLight.intensity = 2 - nightLevel * 0.85;
      ambientLight.color.copy(ambientDayColor).lerp(ambientNightColor, nightLevel);
      sunlight.intensity = 2.1 - nightLevel * 1.3;
      sunlight.color.copy(sunDayColor).lerp(sunNightColor, nightLevel);
    }
    // far views (title, planet overview) leave out residents away from the player: a few pixels each
    if (phase === 'title' || overviewState !== 'closed') for (const resident of residentList) resident.group.visible = resident.present && resident.position.distanceTo(player.position) < 4;
    if (phase !== 'title' && overviewState !== 'closed') overviewFrame(dt);
    else if (phase !== 'title') {
      // ---- player
      player.group.userData.dialogueOpen = ui.dialogueOpen || !!conversation;
      const g = gesture && gesture.until > time ? gesture.name : (carrying ? 'carry' : 'none');
      player.presentation.gesture = g;
      player.presentation.carrying = carrying;
      player.presentation.lookAt = conversation?.focusPosition ?? null;
      const frozen = ui.blocked || cinematic.active || director.busyNow || homeCutting;
      player.update(dt, frozen ? noInput : { ...ui.input, jump: false }, follow.forward);
      if (ui.input.shout && !frozen && phase === 'playing') director.freeShout(player.position);
      ui.input.shout = false;
      if (conversation) {
        const heading = conversation.position.clone().sub(player.position).projectOnPlane(player.normal);
        if (heading.lengthSq() > .01) player.forward.copy(turnHeading(player.forward, heading.normalize(), player.normal, 1 - Math.exp(-dt * 4)));
      }
      // granny's house: step into her doorway and the scene cuts to the full-size rooms; the gang waits in the yard
      const home = homeInterior();
      const indoors = !!home?.inside(player.position);
      if (player.grounded && !indoors) gang.record(player.position, player.normal);
      gang.update(dt, (normal, near) => groundRadius(world, normal, near));
      procession.update(dt, time, director.phase === 'parade', player.speed, (normal, near) => groundRadius(world, normal, near));
      if (home && phase === 'playing' && !ui.blocked && !cinematic.active && !conversation && !homeCutting) {
        if (!indoors && home.atDoor(player.position)) homeCut(() => { placeAt(home.entry.position, home.entry.forward, true); director.enteredHome(); });
        else if (indoors && home.atExit(player.position)) homeCut(() => placeAt(home.exit.position, home.exit.forward, false));
      }
      if (cinematic.active) cinematic.update(dt, camera);
      else if (wardrobeView) wardrobeCamera(dt);
      else follow.update(dt, player, world);
      lighting.update(player.renderPosition, player.renderNormal, follow.forward, dt);
      if (phase === 'arrival' && !follow.presenting && !cinematic.active) {
        ui.setTransition(false); phase = 'playing';
        director.begin();
        refreshHud();
        // the day already ended on an earlier visit: show the essay again, then let them roam the night
        if (director.phase === 'done') setTimeout(() => showEssay(), 1200);
      }
      director.update(dt, player.position);
      updateResidents(residentList, { time, dt, playerPosition: player.position, talkingId: conversation?.id, speaking: ui.dialogueSpeaking, day, farView: camera.position.length() > PLANET_RADIUS + 16 });
      // anyone standing right in front of the lens fades out instead of filling the screen
      for (const resident of residentList) {
        const d = resident.focusPosition.distanceTo(camera.position);
        resident.character.group.userData.cameraVisibility = Math.min(1, Math.max(0, (d - 0.9) / 0.9));
      }
      if (!ui.menuOpen) activeGame?.update(dt);
      animateCards(dt);

      // ---- what E would do here
      activeAction = null;
      if (phase === 'playing' && !ui.blocked && !cinematic.active) {
        let best = Infinity;
        for (const action of [...director.actions(player.position), ...(overviewState === 'closed' ? collectibles.actions(player.position) : [])]) {
          const d = action.position.distanceTo(player.position) + (action.disabled ? 0.5 : 0) - (action.priority ?? 0);
          if (d < best) { best = d; activeAction = action; }
        }
      }
      collectibles.setEnabled(overviewState === 'closed' && phase === 'playing' && !cinematic.active);
      collectibles.update(time, player.position, camera);
      if (phase === 'playing') trackPlaces(dt);
      ui.setPrompt(activeAction ? { subject: activeAction.subject, action: activeAction.action } : null);

      hudElapsed += dt;
      if (hudElapsed > 0.5) { hudElapsed = 0; refreshHud(); }
      const objective = director.objective(player.position);
      if (objective.target && !cinematic.active) {
        towardTarget.copy(objective.target).sub(player.position).projectOnPlane(player.normal).normalize();
        const right = follow.forward.clone().cross(player.normal).normalize();
        const bearing = Math.atan2(towardTarget.dot(right), towardTarget.dot(follow.forward));
        const distance = Math.acos(Math.min(1, Math.max(-1, player.normal.dot(objective.target.clone().normalize())))) * world.radius;
        ui.setDestination(objective.targetName, distance, bearing);
      } else ui.setDestination(null);
      ui.setOverviewAvailable(!overviewRefusalNow());

      sound.update({ dt, moving: player.moving, grounded: player.grounded, sprinting: ui.input.sprint,
        water: world.isWater(player.position), active: phase === 'playing' && !ui.blocked,
        listener: { position: player.renderPosition, forward: follow.forward, normal: player.renderNormal } });

      // the train sounds its horn when it passes near you
      const loco = world.anchors.paths.train?.[0];
      if (loco && loco.distanceTo(player.position) < 7) host.sound.cue('train', loco);
      for (const signal of world.drainSignals?.() ?? []) {
        const reach = signal.name === 'bell' ? 12 : signal.name === 'boom' ? 9 : 5;
        if (signal.at.distanceTo(player.position) < reach) host.sound.cue(signal.name as 'boom' | 'bell' | 'arcade', signal.at);
      }
      // fireworks over the village once the parade is over
      fireworkClock -= dt;
      if (fireworkClock <= 0 && (director.phase === 'calls' || director.phase === 'done' || director.phase === 'farewell') && !ui.blocked) {
        fireworkClock = 2.2 + Math.random() * 3;
        host.fireworks?.(player.position.clone().addScaledVector(follow.forward, 6 + Math.random() * 5), 1);
      }
      saveElapsed += dt; if (saveElapsed >= 5) { saveElapsed = 0; savePose(); }
      const ratio = quality.update(rawDt);
      if (ratio !== undefined) { renderer.setPixelRatio(ratio); resize(); }
    } else titleCamera();

    // ---- time of day
    const dusk = Math.max(smoothstep(15.5, 18, hour) * (1 - smoothstep(19, 20.5, hour)),
      smoothstep(5.1, 6.1, hour) * (1 - smoothstep(7, 8.5, hour))) * 0.78;
    const night = nightLevel * 0.95;
    sky.setHour(hour); sky.setDusk(dusk); fx.setDusk(dusk);
    toonShared.uNight.value = night;
    toonShared.uFocus.value.copy(player.position).addScaledVector(player.normal, 0.7);
    world.setTime(phase === 'title' ? 0.02 : environmentDay);
    if (phase !== 'title') { sound.setDay(environmentDay, player.position); ui.setClock(hour); }

    sky.update(time, phase !== 'title' ? player.renderNormal : undefined, player.renderForward);
    fireworks.update(time);
    fx.update({ time, dt, playerPosition: phase !== 'title' ? player.renderPosition : undefined, playerNormal: phase !== 'title' ? player.renderNormal : undefined, playerSpeed: phase !== 'title' ? player.speed : 0, day: environmentDay });
    world.update(time, dt); ui.update(time);
    bubbles.update(camera, worldHost.clientWidth, worldHost.clientHeight);
    shadows.refresh();
    inkRenderer.render(dt);
    if (captureRequest) { const deliver = captureRequest; captureRequest = null; deliver(snapshotCanvas(renderer.domElement)); }
    if (clip) {
      clip.frame(renderer.domElement);
      ui.setRecording(true, clip.seconds);
      if (clip.seconds >= 15) void finishClip();
    }
    frames++; frameSeconds += rawDt;
    if (frameSeconds > 1) { fps = Math.round(frames / frameSeconds); frames = 0; frameSeconds = 0; }
    if (import.meta.env.DEV && now - lastEvidence > 150) {
      worldHost.dataset.gameState = JSON.stringify({
        ready: true, phase, story: director.phase, recruited: progress.recruited, stations: director.stationsDone, gang: gang.ids, carrying,
        action: activeAction ? `${activeAction.subject}:${activeAction.action}` : null, dialogueOpen: ui.dialogueOpen, blocked: ui.blocked,
        busy: director.busyNow, minigame: !!activeGame && !activeGame.done, objective: director.objective(player.position).title, day: +day.toFixed(3),
        position: player.position.toArray(), normal: player.normal.toArray(), forward: follow.forward.toArray(),
        grounded: player.grounded, moving: player.moving, fps, shotHeld, endingShown,
        renderStats: inkRenderer.stats(), world: world.stats(), pixelRatio: renderer.getPixelRatio(), sound: sound.emitterDebug(),
      }); lastEvidence = now;
    }
    void playerNick;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch(error => {
  console.error(error);
  ui.showError(() => gameText('loadError'), () => location.reload());
});
