// The page: the first sight, playing, the cloth taken from the loom, and the cloths kept.
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/600.css';
import './style.css';
import { NAME_LONG, among, lasts, lit, readPiece, slight, trimmed, weave, type Event, type Piece } from '../core/cloth';
import { Line } from '../core/line';
import { glimpse, understand, type Frame, type Sense } from '../core/sense';
import { openBreath, openCamera, type Moment, type Watch } from '../see/watch';
import { Player } from '../core/play';
import { RAGAS, raga, ragaOfHour, type Raga } from '../core/ragas';
import { playPiece, sing, usesMa } from '../sound/playback';
import { SA, makeSound, type Sound } from '../sound/sound';
import { pieceToWav } from '../sound/wav';
import { STRINGS as S } from '../strings';
import { across, bright, clothLayout, clothPicture, DYE, drawBorder, drawCloth, drawThread, drawWarp, ROOM, PALE } from './loom';

type Lang = 'hi' | 'en';
type Screen = 'first' | 'learn' | 'play' | 'more' | 'choose' | 'together' | 'finished' | 'kept' | 'helper' | 'ragas';
type Pitch = keyof typeof SA;

const store = {
  get: (k: string) => { try { return localStorage.getItem(`tana:${k}`); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(`tana:${k}`, v); return true; } catch { return false; } },
};
const kept = (): Piece[] => { try { return (JSON.parse(store.get('kept') ?? '[]') as unknown[]).map(readPiece).filter((p): p is Piece => !!p); } catch { return []; } };
const put = (p: Piece) => store.set('kept', JSON.stringify(among(kept(), p)));
const isKept = (p: Piece) => kept().some((k) => k.made === p.made);
/** The same cloth, where it lies, under the name it has now. */
const rename = (p: Piece) => store.set('kept', JSON.stringify(kept().map((k) => (k.made === p.made ? { ...k, name: p.name } : k))));

// A weaving that was never finished, because the phone rang or died or the page was put away, is kept now. One of a
// note or two is only offered, and stays written down until something new is woven.
let left: Piece | null = null;
try { left = readPiece(JSON.parse(store.get('now') || 'null')); } catch { /* half written: nothing to keep */ }
if (left && !slight(left) && put(left)) store.set('now', '');

let lang: Lang = store.get('lang') === 'en' ? 'en' : 'hi';
let pitch: Pitch = (store.get('pitch') as Pitch) in SA ? (store.get('pitch') as Pitch) : 'middle';
let scanMs = Number(store.get('scan')) || 2000;
let screen: Screen = 'first';
let current: Raga = ragaOfHour(new Date().getHours());
let soundOnly = false;

const ui = document.querySelector<HTMLElement>('#ui')!;
const canvas = document.querySelector<HTMLCanvasElement>('#loom')!;
const g = canvas.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- the sounding ----

interface Live { ctx: AudioContext; sound: Sound; timer: number }
let live: Live | null = null;

function openSound(ragaId: string, sa: number): Live {
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const sound = makeSound(ctx, { sa, ma: usesMa(ragaId) });
  const drone = () => sound.drone(ctx.currentTime + 1);
  drone();
  void ctx.resume();
  return { ctx, sound, timer: window.setInterval(drone, 200) };
}

function hush() {
  if (!live) return;
  clearInterval(live.timer);
  void live.ctx.close();
  live = null;
}

// ---- the screen stays on ----
// Whoever plays by an eyebrow or a breath never touches the phone, and a phone untouched puts its screen out.
let wakeLock: WakeLockSentinel | null = null, waking = false;
const PLAYING = new Set<Screen>(['learn', 'play', 'more', 'choose', 'together']);
const needsScreen = () => !document.hidden && (PLAYING.has(screen) || hearing !== null);

async function wake() {
  if (!needsScreen()) {
    void wakeLock?.release().catch(() => {});
    wakeLock = null;
    return;
  }
  if (waking || (wakeLock && !wakeLock.released) || !('wakeLock' in navigator)) return;
  waking = true;
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { console.warn(e); /* a low battery may refuse: play on */ }
  waking = false;
  if (!needsScreen()) void wake();
}

// ---- a weaving ----

/** One person at the loom: their line, what they are holding down, and what is watched for them. */
interface Part {
  player: Player | null;
  held: Set<string>;
  wasOpen: boolean;
  sense: Sense | null;
  movement: { open: boolean; level: number } | null;
  /** With two faces, which one is theirs: 0 the left in the picture, 1 the right. */
  side: 0 | 1 | null;
  loud: number;
  levelAt: number;
}
const part = (): Part => ({ player: null, held: new Set(), wasOpen: false, sense: null, movement: null, side: null, loud: 0.7, levelAt: 0 });
let parts: [Part, Part] = [part(), part()];
let together = false;
let events: Event[] = [];
let zero = 0, begunAt = 0, rested = false, lastPress = 0, lastSound = 0;
/** When this weaving was begun: what tells it from the others. */
let made = '';
/** What the weaving on the loom has been called, if it was taken off and named. */
let named: string | undefined;

const now = () => (live ? live.ctx.currentTime - zero : 0);

function newPlayers() {
  parts.forEach((p, who) => {
    p.player = new Player(new Line(current), (e) => {
      if (e.kind === 'lift') p.loud = p.movement && !p.held.size ? 0.4 + 0.6 * p.movement.level : 0.7;
      record({ t: +e.t.toFixed(3), who, kind: e.kind, note: e.note, level: +p.loud.toFixed(2) });
    });
    p.wasOpen = false;
  });
}

function record(event: Event) {
  events.push(event);
  sing(live!.sound, current.id, event, live!.ctx.currentTime);
  if (event.kind !== 'level') keepNow();
}

const soFar = (): Piece => trimmed({ v: 1, raga: current.id, sa: SA[pitch], made, events, name: named });
/** Written down as it grows, not only when "Finished" is pressed. */
function keepNow() {
  // Only while it is on the loom: hearing a finished cloth again must not write it down anew.
  const onLoom = screen === 'play' || screen === 'learn' || screen === 'more' || screen === 'choose' || screen === 'together';
  if (live && onLoom && events.length) store.set('now', JSON.stringify(soFar()));
}

/** Tell each player how things stand. Called at once on a press, and again with every picture. */
function feed() {
  if (!live || (screen !== 'play' && screen !== 'learn')) return;
  parts.forEach((p, who) => {
    if (!p.player) return;
    const open = p.held.size > 0 || !!p.movement?.open;
    p.player.feed(now(), { open, began: open && !p.wasOpen, ended: !open && p.wasOpen }, parts[1 - who].player?.note ?? null);
    p.wasOpen = open;
    if (!open) return;
    lastSound = performance.now();
    // How far the movement is open is heard moment by moment.
    const want = p.movement ? 0.4 + 0.6 * p.movement.level : p.loud;
    if (!p.held.size && p.player.note && now() - p.levelAt > 0.1 && Math.abs(want - p.loud) > 0.15) {
      p.loud = want;
      p.levelAt = now();
      record({ t: +p.levelAt.toFixed(3), who, kind: 'level', note: p.player.note, level: +want.toFixed(2) });
    }
  });
}

/** Whose is this key or finger? */
function whose(source: string, rightHalf: boolean): 0 | 1 {
  if (!together) return 0;
  // Keys and fingers belong to whoever is not watched; if both are, to the first.
  const [a, b] = parts.map((p) => !!p.sense);
  if (a !== b) return a ? 1 : 0;
  if (a) return 0;
  // Two by hand: one has the left of the keyboard and of the screen, the other the right, Enter and the arrows.
  if (source.startsWith('pointer')) return rightHalf ? 1 : 0;
  return /^key:(Enter|NumpadEnter|Numpad|Arrow|Key[YUIOPHJKLNM]|Digit[7890]|Semicolon|Quote|Comma|Period|Slash|Bracket)/.test(source) ? 1 : 0;
}

// ---- learning a movement ----

type Phase = 'ask' | 'loading' | 'still' | 'move' | 'unclear' | 'refused';
let watch: Watch | null = null, phase: Phase = 'ask', wanted: Watch['kind'] = 'camera', learner: 0 | 1 = 0;
let stir = 0, mirrored = 0, seeing: 'face' | 'noFace' | 'dark' | null = null;
let still: Frame[] = [], moved: Frame[] = [], lesson = 0, lastFaceX = 0.5;
/** How far the one being learnt is from their stillness, so that they can see it. */
let glance: ((f: Frame) => number) | null = null;
/** When the camera or microphone began: its first readings are not steady, and open no note. */
let watchedSince = 0;
const SETTLE = 500;
/** Whether the room was already dark when somebody was learnt: then the dark is what they are read in. */
let dim = false;
const watching = (w: Watch) => {
  watchedSince = seenAt = performance.now();
  lost = null;
  w.onOver(() => { if (watch === w) takenAway(); });
  w.start(see);
  if (w.over()) takenAway();
};

/** When the last picture or breath came, and what was taken away and is being asked for again. */
let seenAt = 0, lost: Watch['kind'] | null = null, triedAt = 0, opening = 0;
const UNSEEN = 800, ASK_AGAIN = 5000;

/** Nothing can be seen: no movement is meant by it, so a note that is open by one closes. */
function unseen() {
  if (!live) return;
  // A little ahead, so that the gate takes it for long enough to close at once.
  for (const p of parts) if (p.sense && p.movement) { p.sense.gate.feed(now() + 0.5, null); p.movement = null; }
  feed();
}

/** A phone call, another program that wants the camera, a plug pulled out. */
function takenAway() {
  const kind = watch!.kind;
  unseen();
  watch!.stop();
  watch = null;
  seeing = null;
  if (screen === 'learn') {
    lesson++;
    phase = 'refused';
    return render();
  }
  lost = kind;
  triedAt = performance.now();
  void reopen(kind);
}
/** Who played, and what was watched for them, before "Learn again": until something new is learnt. */
type Before = { together: boolean; kind: Watch['kind'] | undefined; senses: Pick<Part, 'sense' | 'side'>[] };
let previous: Before | null = null;
const loomNow = (): Before => ({
  together,
  kind: parts.some((p) => p.sense?.kind === 'breath') ? 'breath' : parts.some((p) => p.sense) ? 'camera' : undefined,
  senses: parts.map(({ sense, side }) => ({ sense, side })),
});

/** The face model is put away when nobody is watched by their face. */
function spareFace() {
  if (!parts.some((p) => p.sense?.kind === 'face')) watch?.dropFace();
}
/** The face model is slow here, and there was nothing quicker to watch. */
let slowFace = false;

function unwatch() {
  lesson++;
  watch?.stop();
  watch = null;
  parts.forEach((p) => { p.sense = null; p.movement = null; p.side = null; });
  seeing = null;
  lost = null;
  stir = 0;
}

/** The part of a moment that is one person's: all of it, or their own face. */
function frameFor(side: 0 | 1 | null, m: Moment): Moment {
  if (side === null || !m.faces) return m;
  // With both in view, left is left; with one, it is whose half they are in.
  const found = m.faces.length > 1 ? m.faces[side ? m.faces.length - 1 : 0] : m.faces.find((f) => (f.x > 0.5 ? 1 : 0) === side);
  return { ...m, face: found?.values ?? null, picture: undefined };
}

function see(m: Moment) {
  seenAt = performance.now();
  if (m.blank && screen === 'play') return unseen();
  stir = Math.max(m.stir, stir * 0.85);
  if (m.faces?.length) lastFaceX = m.faces[0].x;
  // "I cannot see you" is said only when it is a face that is being watched.
  const lost = parts.some((p) => p.sense?.kind === 'face' && !frameFor(p.side, m).face);
  seeing = m.dark ? 'dark' : lost ? 'noFace' : m.face ? 'face' : null;
  if (screen === 'learn') {
    const mine = frameFor(parts[learner].side, m);
    if (phase === 'still') still.push(mine);
    else if (phase === 'move') {
      moved.push(mine);
      if (glance) mirrored += (glance(mine) - mirrored) * 0.5;
    }
  }
  if ((screen === 'play' || screen === 'learn') && live && performance.now() - watchedSince > SETTLE) {
    // A face that can hardly be made out gives numbers that move by themselves. If the light has gone since they were
    // learnt, their note closes and no other opens.
    const blind = !!m.dark && !dim;
    for (const p of parts) if (p.sense) p.movement = p.sense.gate.feed(now(), blind && p.sense.kind === 'face' ? null : p.sense.read(frameFor(p.side, m)));
    feed();
  }
}

/** The second person joins: by key or touch, or with ten seconds of their own before the camera. */
async function join(how: 'hand' | 'camera' | 'faces') {
  releaseAll();
  together = true;
  if (how === 'hand') return go('play');
  if (how === 'camera') return learnWith('camera', 1);
  // Two faces: the first keeps the side they are on, and the other side is for whoever joins.
  const first = lastFaceX > 0.5 ? 1 : 0;
  parts[0].side = first;
  parts[1].side = first ? 0 : 1;
  const mine = ++lesson;
  learner = 1;
  phase = 'loading';
  go('learn');
  await watch!.pair(true);
  if (mine === lesson) await measure(mine);
}

function leave() {
  releaseAll();
  together = false;
  const [a, b] = parts;
  b.sense = null;
  b.movement = null;
  a.side = b.side = null;
  void watch?.pair(false);
  // Nobody is left who needs the camera.
  if (!a.sense) unwatch();
  go('play');
}

const SLOW_FPS = 15;

/** Open the camera or microphone again for what has already been learnt, without asking anybody to move. */
async function reopen(kind: Watch['kind']) {
  const mine = ++lesson, here = () => mine === lesson;
  opening++;
  try {
    const w = kind === 'camera' ? await openCamera() : await openBreath(live!.ctx);
    if (!here()) return w.stop();
    if (parts.some((p) => p.sense?.kind === 'face')) {
      await w.loadFace();
      await w.pair(parts.filter((p) => p.sense?.kind === 'face' && p.side !== null).length > 1);
    }
    if (!here()) return w.stop();
    watch = w;
    watching(w);
  } catch (e) {
    // A key or a touch plays all the same.
    console.warn(e);
  } finally {
    opening--;
  }
}

/** Everybody back at the loom as they were, the camera or microphone opened again if it was put away. */
function restore(was: Before) {
  const same = !!was.kind && watch?.kind === was.kind;
  if (same) lesson++;
  else unwatch();
  together = was.together;
  was.senses.forEach((s, i) => Object.assign(parts[i], s));
  if (same) {
    void watch!.pair(parts.filter((p) => p.sense?.kind === 'face' && p.side !== null).length > 1);
    spareFace();
  } else if (was.kind) void reopen(was.kind);
}

/** "Back" from the learning: to the loom if anything was woven or learnt, with what was learnt before. */
function back() {
  if (learner) return leave();
  if (!previous && !events.length) return go('first');
  const was = previous;
  previous = null;
  if (was) restore(was);
  else unwatch();
  go('play');
}

/** A key or a touch instead of being watched. Two who were playing go on as two. */
function byHand() {
  if (learner) lesson++;
  else {
    unwatch();
    together = previous?.together ?? false;
    previous = null;
  }
  go('play');
}

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** The ten seconds: be still, then do something easy. */
async function learnWith(kind: Watch['kind'], who: 0 | 1 = 0) {
  releaseAll();
  // A new weaving puts away what was watched before, so it comes first.
  if (!live) begin(false);
  // Learning the first again keeps what was learnt until there is something new; a second person joins what is there.
  previous = who === 0 && (parts[0].sense || together) ? loomNow() : null;
  const reuse = who === 0 && watch?.kind === kind;
  if (reuse) {
    together = false;
    parts[1].sense = null;
    parts[1].movement = null;
    parts[0].side = parts[1].side = null;
    void watch!.pair(false);
  } else if (who === 0) {
    unwatch();
    together = false;
  }
  learner = who;
  const mine = ++lesson, here = () => mine === lesson;
  const say = (p: Phase) => { phase = p; render(); };
  wanted = kind;
  screen = 'learn';
  if (watch) {
    // The model may have been put away, as not needed.
    if (watch.kind === 'camera') await watch.loadFace();
    return here() ? measure(mine) : undefined;
  }
  say('ask');
  try {
    const w = kind === 'camera' ? await openCamera() : await openBreath(live!.ctx);
    if (!here()) return w.stop();
    watch = w;
  } catch (e) {
    console.warn(e);
    if (here()) say('refused');
    return;
  }
  if (kind === 'camera') {
    say('loading');
    await watch.loadFace();
    if (!here()) return;
  }
  watching(watch);
  await measure(mine);
}

async function measure(mine: number) {
  const here = () => mine === lesson;
  const say = (p: Phase) => { phase = p; render(); };
  parts[learner].sense = null;
  parts[learner].movement = null;
  still = [];
  moved = [];
  glance = null;
  mirrored = 0;
  say('still');
  // A second to settle before the stillness is measured.
  await wait(1000);
  if (!here()) return;
  still = [];
  await wait(2500);
  if (!here()) return;
  glance = glimpse(still);
  say('move');
  await wait(7000);
  if (!here()) return;
  // Fewer pictures than this in the seven seconds, with the model looking, and its note comes late.
  const slow = watch?.kind === 'camera' && watch.names.length > 0 && moved.length < 7 * SLOW_FPS;
  const sense = understand(still, moved, slow);
  dim = moved.filter((m) => (m as Moment).dark).length > moved.length / 2;
  still = moved = [];
  glance = null;
  if (!sense) return say('unclear');
  previous = null;
  parts[learner].sense = sense;
  slowFace = slow && sense.kind === 'face';
  spareFace();
  lastPress = performance.now();
  go('play');
}

function press(source: string, rightHalf = false) {
  lastPress = performance.now();
  stopScan();
  if (parts.some((p) => p.held.has(source))) return;
  if (!holding()) heldSince = performance.now();
  parts[whose(source, rightHalf)].held.add(source);
  feed();
  invite(source, rightHalf);
}

/**
 * The second player is let in by their first note, not by a menu: a hand that comes and stays while somebody else is
 * playing, by their movement, by another key, or on the other half of the screen, is asked whether it would like to.
 */
let invited = false;
const STAYS = 1200, ASKED_FOR = 10_000;
function invite(source: string, rightHalf: boolean) {
  if (invited || together || oneSwitch || screen !== 'play') return;
  const others = [...parts[0].held].filter((s) => s !== source);
  // Two fingers on the same half of the screen are one hand.
  const beside = !!parts[0].sense || others.some((s) => !(s.startsWith('pointer') && source.startsWith('pointer')) || halves.get(s) !== rightHalf);
  halves.set(source, rightHalf);
  if (!beside) return;
  const weaving = made;
  setTimeout(() => {
    if (invited || together || screen !== 'play' || made !== weaving || !parts[0].held.has(source)) return;
    invited = true;
    const ask = button(S.togetherAsk[lang], () => void join('hand'), 'ask');
    ui.querySelector('.top')?.append(ask);
    setTimeout(() => ask.remove(), ASKED_FOR);
  }, STAYS);
}
const halves = new Map<string, boolean>();
function release(source: string) {
  if (parts.map((p) => p.held.delete(source)).includes(true)) { lastPress = performance.now(); feed(); }
}
function releaseAll() {
  parts.forEach((p) => p.held.clear());
  feed();
}
const holding = () => parts.some((p) => p.held.size > 0);
/** Close whatever is open, by hand or by movement, before the loom is left. */
function closeNotes() {
  parts.forEach((p) => (p.movement = null));
  releaseAll();
}
let heldSince = 0;
/** A hold this long, with one switch, asks for the buttons. A rest never does so by itself for a long while. */
const ASK = 5000, LONG_REST = 90_000;

function begin(play = true) {
  unwatch();
  hush();
  live = openSound(current.id, SA[pitch]);
  zero = live.ctx.currentTime;
  events = [];
  made = new Date().toISOString();
  named = undefined;
  invited = false;
  left = null;
  off = null;
  previous = null;
  slowFace = false;
  parts = [part(), part()];
  together = false;
  rested = false;
  begunAt = lastPress = performance.now();
  newPlayers();
  if (play) go('play');
}

/**
 * Another raga or another height in the middle. A cloth is heard in one raga at one height, so this begins a new one,
 * and what was woven is kept, unless it is only a note or two. The same people go on playing.
 */
function change(to: { raga?: Raga; pitch?: Pitch }) {
  if ((to.raga ?? current) === current && (to.pitch ?? pitch) === pitch) return;
  releaseAll();
  if (events.length) {
    const woven = soFar();
    if (!slight(woven)) {
      // No room to keep it: it is shown, to be saved, rather than lost.
      if (!put(woven)) return finish();
      store.set('now', '');
    }
    events = [];
    made = new Date().toISOString();
    named = undefined;
  }
  current = to.raga ?? current;
  if (to.pitch) { pitch = to.pitch; store.set('pitch', pitch); }
  hush();
  live = openSound(current.id, SA[pitch]);
  zero = live.ctx.currentTime;
  newPlayers();
  // The microphone was listening on the old sound, which is gone. What was learnt still holds. It may still be
  // opening for the sound before this one: go by what was learnt, and the last opening takes the newest sound.
  if (parts.some((p) => p.sense?.kind === 'breath')) {
    watch?.stop();
    watch = null;
    void reopen('breath');
  }
}

// ---- the cloth that is finished ----

let piece: Piece | null = null;
let keptOk = true;
/** The loom as it was left, so that "Finished" can be taken back. */
let off: Before | null = null;

/** The sound is left to die away by itself, and then put away. */
function ringOut() {
  if (!live) return;
  const { ctx, timer } = live;
  clearInterval(timer);
  live = null;
  setTimeout(() => void ctx.close(), 3500);
}

/** The cloth has just been cut from the loom, and is seen to come off it. */
let cut = false;

function finish() {
  off = loomNow();
  closeNotes();
  unwatch();
  ringOut();
  cut = true;
  if (!events.length) { piece = null; go('finished'); return; }
  piece = soFar();
  keptOk = put(piece);
  // With no room among the kept, it stays where it was written as it grew.
  if (keptOk) store.set('now', '');
  go('finished');
}

function playOn() {
  const was = off!;
  off = null;
  live = openSound(current.id, SA[pitch]);
  zero = live.ctx.currentTime - (events.length ? events[events.length - 1].t + 0.5 : 0);
  newPlayers();
  lastPress = performance.now();
  restore(was);
  go('play');
}

const day = (p: Piece) => new Date(p.made).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const title = (p: Piece) => `${p.name || raga(p.raga)[lang]} · ${day(p)}`;

function pictureOf(p: Piece) {
  const { figures, length } = weave(p.events);
  return clothPicture(figures, length, p.events.some((e) => e.who === 1), title(p), 'Mukta, sans-serif');
}

/** The cloth itself, small, to know it by. */
function smallOf(p: Piece) {
  const big = pictureOf(p), little = h('canvas', { width: 180, height: 240, className: 'little' });
  // The newest end of the cloth, and no more of it than fits.
  const tall = Math.min(big.height - 190, (big.width * 4) / 3);
  little.getContext('2d')!.drawImage(big, 0, big.height - 170 - tall, big.width, tall, 0, 0, 180, 240);
  return little;
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

const fileName = (p: Piece, ext: string) => `tana-bana-${p.made.slice(0, 16).replace(/[:T]/g, '-')}-${p.raga}.${ext}`;

let hearing: number | null = null, lamp = 0;
function darken() {
  cancelAnimationFrame(lamp);
  ui.querySelector('.lamp')?.remove();
}

/** While a cloth is heard, a light goes from figure to figure: what one sees is what one played. */
function light(p: Piece, start: number) {
  const cloth = ui.querySelector<HTMLElement>('.cloth'), sheet = cloth?.querySelector('canvas');
  if (!cloth || !sheet) return;
  const { figures, length } = weave(p.events), L = clothLayout(length);
  // A small picture laid over the cloth is enough for soft light.
  const over = h('canvas', { className: 'lamp', width: L.W / 4, height: Math.round(L.H / 4) });
  over.setAttribute('aria-hidden', 'true');
  cloth.firstElementChild!.append(over);
  const o = over.getContext('2d')!;
  let at: { x: number; y: number }[] = [];
  const step = () => {
    if (!live) return;
    const spots = lit(figures, live.ctx.currentTime - start).map(({ u, note }) => ({ x: (L.x + L.w * (0.08 + 0.84 * across(note))) / 4, y: (L.top + (L.full - u) * L.speed) / 4 }));
    // It glides from one to the next; with less motion asked for, it is simply there.
    at = spots.map((s, i) => {
      const was = at[i] ?? at[0];
      return !was || calm.matches ? s : { x: was.x + (s.x - was.x) * 0.2, y: was.y + (s.y - was.y) * 0.2 };
    });
    o.globalCompositeOperation = 'source-over';
    o.clearRect(0, 0, over.width, over.height);
    o.fillStyle = 'rgba(36,26,22,0.62)';
    o.fillRect(0, 0, over.width, over.height);
    o.globalCompositeOperation = 'destination-out';
    for (const { x, y } of at) {
      const glow = o.createRadialGradient(x, y, 8, x, y, 46);
      glow.addColorStop(0, '#000');
      glow.addColorStop(0.55, '#000d');
      glow.addColorStop(1, '#0000');
      o.fillStyle = glow;
      o.fillRect(x - 46, y - 46, 92, 92);
    }
    if (at.length) cloth.scrollTop = (at[0].y / over.height) * sheet.clientHeight - cloth.clientHeight / 2;
    lamp = requestAnimationFrame(step);
  };
  step();
}

function hear(p: Piece, button: HTMLButtonElement) {
  const stop = () => {
    if (hearing !== null) clearTimeout(hearing);
    hearing = null;
    darken();
    hush();
    button.textContent = S.hear[lang];
    void wake();
  };
  if (hearing !== null) return stop();
  live = openSound(p.raga, p.sa);
  const start = live.ctx.currentTime + 0.2;
  playPiece(live.sound, p, start);
  button.textContent = S.stop[lang];
  hearing = window.setTimeout(stop, (lasts(p) + 3) * 1000);
  light(p, start);
  void wake();
}

// ---- the screens ----

type Child = Node | string | null | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.filter((k): k is Node | string => !!k));
  return el;
}
const button = (text: string, onclick: (b: HTMLButtonElement) => void, className = '') => {
  const b = h('button', { type: 'button', className }, text);
  b.onclick = () => onclick(b);
  return b;
};
const pressed = (b: HTMLButtonElement, on: boolean) => { b.setAttribute('aria-pressed', String(on)); return b; };

function go(to: Screen) {
  screen = to;
  render();
}

function render() {
  if (hearing !== null) { clearTimeout(hearing); hearing = null; darken(); hush(); }
  document.documentElement.lang = lang;
  document.title = `${S.title[lang]} · ${screen === 'first' ? S.lead[lang] : current[lang]}`;
  // Leaving for the first sight or the kept cloths puts the camera away, and the loom is left for good.
  if (screen === 'first' || screen === 'kept') off = null;
  if (screen === 'first' || screen === 'kept' || screen === 'helper' || screen === 'ragas') { unwatch(); hush(); }
  document.body.classList.toggle('dark', screen === 'play' && soundOnly);
  canvas.tabIndex = screen === 'play' ? 0 : -1;
  canvas.setAttribute('aria-hidden', String(screen !== 'play'));
  if (screen === 'play') { canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', S.loomLabel[lang]); }
  ui.replaceChildren(...screens[screen]());
  ui.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
  if (screen === 'play') canvas.focus({ preventScroll: true });
  startScan();
  void wake();
}

const first = <T extends HTMLElement>(el: T) => { el.dataset.first = ''; return el; };

const screens: Record<Screen, () => Node[]> = {
  first: () => [
    h('div', { className: 'top' }, h('h1', {}, S.title[lang]), h('p', {}, S.lead[lang])),
    h('div', { className: 'spacer' }),
    // Somebody with one switch cannot be asked to move for a camera: the switch plays at once.
    first(button(S.start[lang], () => (oneSwitch ? begin() : void learnWith('camera')), 'main')),
    h('div', { className: 'row pad' },
      button(S.noCamera[lang], () => begin(), 'quiet'),
      button(S.byBreath[lang], () => void learnWith('breath'), 'quiet'),
      left ? button(S.lastCloth[lang], () => { piece = left; keptOk = true; go('finished'); }, 'quiet') : null,
      kept().length ? button(S.kept[lang], () => go('kept'), 'quiet') : null,
      button(S.otherLang[lang], () => { lang = lang === 'hi' ? 'en' : 'hi'; store.set('lang', lang); render(); }, 'quiet')),
    h('div', { className: 'row' },
      button(S.forHelper[lang], () => go('helper'), 'quiet'),
      button(S.aboutRagas[lang], () => go('ragas'), 'quiet')),
    h('div', { className: 'spacer' }),
  ],
  learn: () => {
    const theirs = learner ? `${S.second[lang]} ` : '';
    const words = { ask: wanted === 'camera' ? S.askCamera : S.askMic, loading: S.loading, still: S.beStill, move: wanted === 'camera' ? S.doMove : S.doBreathe, unclear: S.unclear, refused: S.refused }[phase];
    const failed = phase === 'unclear' || phase === 'refused';
    const line = h('p', { className: 'large' }, theirs + words[lang]);
    line.setAttribute('aria-live', 'assertive');
    return [
      h('div', { className: 'top' }, line, h('p', { id: 'seen' })),
      h('div', { className: 'spacer' }),
      h('div', { className: 'bar' },
        phase === 'unclear' ? first(button(S.look[lang], () => void measure(++lesson))) : null,
        (failed ? first : <T>(x: T) => x)(button(S.useKey[lang], byHand)),
        button(S.back[lang], back)),
    ];
  },
  play: () => {
    // Two, so that a hand that slips does little harm. "Finished" is last, so that one switch comes to it last.
    const bar = h('div', { className: 'bar' },
      button(S.more[lang], () => { closeNotes(); go('more'); }),
      button(S.finish[lang], finish));
    const say = h('div', { className: 'top' }, h('p', {}, S.inRaga[lang](current[lang])), h('p', { id: 'how' }, events.length ? '' : S.howTo[lang]));
    say.setAttribute('aria-live', 'polite');
    say.append(h('p', { id: 'seen' }));
    return [say, soundOnly ? h('p', { className: 'word' }, S.picture[lang]) : h('div', { className: 'spacer' }), bar];
  },
  more: () => [
    h('div', { className: 'sheet' },
      h('h2', {}, S.more[lang]),
      first(button(S.back[lang], () => go('play'))),
      together ? button(S.alone[lang], leave) : button(S.together[lang], () => go('together')),
      button(`${S.choose[lang]}: ${current[lang]}`, () => go('choose')),
      button(soundOnly ? S.showPicture[lang] : S.picture[lang], () => { soundOnly = !soundOnly; go('play'); }),
      button(S.learnAgain[lang], () => void learnWith(parts[0].sense?.kind === 'breath' ? 'breath' : (watch?.kind ?? 'camera')))),
  ],
  together: () => {
    const watched = parts[0].sense;
    return [h('div', { className: 'sheet' },
      h('h2', {}, S.together[lang]),
      h('p', {}, watched ? S.otherByHand[lang] : S.twoByHand[lang]),
      first(button(S.useKey[lang], () => void join('hand'))),
      // Another face beside a face; or a camera for the second when the first plays by hand.
      watched?.kind === 'face' && watch ? button(S.secondFace[lang], () => void join('faces')) : null,
      !watch && !lost ? button(S.secondCamera[lang], () => void join('camera')) : null,
      button(S.back[lang], () => go('play')))];
  },
  choose: () => [
    h('div', { className: 'sheet' },
      h('h2', {}, S.choose[lang]),
      events.length ? h('p', { className: 'about' }, S.newCloth[lang]) : null,
      h('div', { className: 'choices' }, ...RAGAS.map((r) => {
        const b = button('', () => { change({ raga: r }); if (screen === 'choose') go('play'); });
        b.append(h('span', {}, r[lang]), h('small', {}, r.when[lang]));
        if (r === current) first(b);
        return pressed(b, r === current);
      })),
      h('h2', {}, S.pitch[lang]),
      h('div', { className: 'row' }, ...(['low', 'middle', 'high'] as const).map((p) => pressed(button(S[p][lang], () => { change({ pitch: p }); if (screen === 'choose') render(); }), p === pitch))),
      // Only somebody who is using one switch needs this.
      oneSwitch ? h('h2', {}, S.scanSpeed[lang]) : null,
      oneSwitch ? h('div', { className: 'row' }, ...[1500, 2000, 3500].map((ms) => pressed(button(S.seconds[lang](ms / 1000), () => { scanMs = ms; store.set('scan', String(ms)); render(); }), ms === scanMs))) : null,
      h('p', { className: 'about' }, S.about[lang]),
      button(S.back[lang], () => go('play'))),
  ],
  finished: () => {
    const again = button(S.again[lang], () => begin());
    const on = off ? first(button(S.keepOn[lang], playOn)) : null;
    const home = button(S.back[lang], () => go('first'));
    if (!piece) return [h('div', { className: 'sheet' }, h('p', {}, S.nothing[lang]), on ?? first(again), on ? again : null, home)].filter((n) => !!n);
    const p = piece;
    const cloth = h('div', { className: 'cloth', tabIndex: 0 });
    // The picture and, while it is heard, the light over it.
    const lies = h('div', {}, pictureOf(p));
    cloth.append(lies);
    cloth.setAttribute('role', 'img');
    cloth.setAttribute('aria-label', `${S.yours[lang]}: ${title(p)}`);
    if (cut) cloth.classList.add('off');
    cut = false;
    const name = h('input', { type: 'text', value: p.name ?? '', maxLength: NAME_LONG, autocomplete: 'off', placeholder: S.nameExample[lang] });
    name.oninput = () => {
      p.name = name.value.trim() || undefined;
      rename(p);
      if (p.made === made) named = p.name;
      if (left?.made === p.made) { left.name = p.name; if (!isKept(p)) store.set('now', JSON.stringify(p)); }
    };
    // The name is woven in under the cloth once it is written.
    name.onchange = () => {
      lies.replaceChildren(pictureOf(p));
      cloth.setAttribute('aria-label', `${S.yours[lang]}: ${title(p)}`);
    };
    let sure = false;
    const remove = button(S.remove[lang], (b) => {
      if (!sure) { sure = true; b.textContent = S.sure[lang]; return; }
      store.set('kept', JSON.stringify(kept().filter((k) => k.made !== p.made)));
      // Gone from everywhere: not offered again, and not brought back at the next start.
      if (left?.made === p.made) { left = null; store.set('now', ''); }
      piece = null;
      go(kept().length ? 'kept' : 'first');
    });
    return [h('div', { className: 'sheet' },
      h('h2', {}, S.yours[lang]),
      cloth,
      h('label', { className: 'name' }, h('span', {}, S.name[lang]), name),
      h('div', { className: 'row' },
        on,
        (on ? <T>(x: T) => x : first)(button(S.hear[lang], (b) => hear(p, b))),
        button(S.savePicture[lang], () => (lies.firstChild as HTMLCanvasElement).toBlob((b) => b && download(b, fileName(p, 'png')))),
        button(S.saveSound[lang], async (b) => {
          b.disabled = true;
          b.textContent = S.making[lang];
          try { download(await pieceToWav(p), fileName(p, 'wav')); } finally { b.disabled = false; b.textContent = S.saveSound[lang]; }
        }),
        // A stray note or two left on a lost page is not among the kept until somebody asks.
        keptOk && !isKept(p) ? button(S.keepIt[lang], () => { keptOk = put(p); if (keptOk && left?.made === p.made) store.set('now', ''); render(); }) : null,
        again, remove, home),
      h('p', { className: 'about', role: 'status' }, !keptOk ? S.notKept[lang] : isKept(p) ? S.keptHere[lang] : ''))];
  },
  helper: () => [
    h('div', { className: 'sheet' },
      h('h2', {}, S.forHelper[lang]),
      h('ul', { className: 'about' }, ...S.helper[lang].map((line) => h('li', {}, line))),
      first(button(S.back[lang], () => go('first')))),
  ],
  ragas: () => [
    h('div', { className: 'sheet' },
      h('h2', {}, S.aboutRagas[lang]),
      h('p', { className: 'about' }, S.about[lang]),
      h('p', { className: 'about' }, S.disagree[lang]),
      h('dl', { className: 'about' }, ...RAGAS.flatMap((r) => [
        h('dt', {}, `${r[lang]} · ${r.when[lang]}`),
        h('dd', {}, `${S.from[lang]}: `, ...r.sources.flatMap((url, i) => [i ? ', ' : '', h('a', { href: url, rel: 'noreferrer', target: '_blank' }, new URL(url).hostname.replace(/^(www|en)\./, ''))])),
      ])),
      first(button(S.back[lang], () => go('first')))),
  ],
  kept: () => [
    h('div', { className: 'sheet' },
      h('h2', {}, S.kept[lang]),
      h('div', { className: 'choices kept' }, ...kept().map((p) => {
        const b = button('', () => { piece = p; keptOk = true; go('finished'); });
        const little = smallOf(p);
        little.setAttribute('aria-hidden', 'true');
        b.append(little, h('span', {}, p.name || raga(p.raga)[lang]), h('small', {}, p.name ? `${raga(p.raga)[lang]} · ${day(p)}` : day(p)));
        return b;
      })),
      first(button(S.back[lang], () => go('first')))),
  ],
};

// ---- one switch ----
// Somebody whose first key is Space or Enter, and who never tabs or points, is taken to have one switch: then the
// focus walks from button to button by itself, and the switch chooses.
let oneSwitch = false, otherWays = false, scanning: number | null = null, idle: number | null = null;

function stopScan() {
  if (scanning !== null) clearInterval(scanning);
  if (idle !== null) clearTimeout(idle);
  scanning = idle = null;
}

function startScan(asked = false) {
  stopScan();
  if (!oneSwitch) return;
  const walk = () => {
    const stops = [...(screen === 'play' ? [canvas] : []), ...ui.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    let i = stops.indexOf(document.activeElement as HTMLElement);
    scanning = window.setInterval(() => {
      i = (i + 1) % stops.length;
      stops[i].focus();
      stops[i].scrollIntoView({ block: 'nearest' });
    }, scanMs);
  };
  // While playing, the switch is the instrument. Somebody who rests must find it still an instrument, so the buttons
  // come when they are asked for, by a long hold, or after a rest far longer than a breath.
  if (screen === 'play' && !asked) idle = window.setTimeout(walk, LONG_REST);
  else walk();
}

const NOT_PLAYING = new Set(['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'ContextMenu']);

addEventListener('keydown', (e) => {
  if (NOT_PLAYING.has(e.key) || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) {
    if (e.key === 'Tab') { otherWays = true; oneSwitch = false; stopScan(); }
    return;
  }
  // Writing a name is not playing, nor is it a switch.
  if ((e.target as HTMLElement).tagName === 'INPUT') return;
  const single = e.key === ' ' || e.key === 'Enter';
  if (!single) { otherWays = true; oneSwitch = false; }
  const became = single && !otherWays && !oneSwitch;
  if (became) oneSwitch = true;
  const onControl = (e.target as HTMLElement).closest?.('button, a, select, input, .cloth');
  if (screen !== 'play' || onControl) return;
  e.preventDefault();
  if (!e.repeat) press(`key:${e.code}`);
});
addEventListener('keyup', (e) => {
  const was = holding();
  release(`key:${e.code}`);
  if (screen === 'play' && oneSwitch && !holding() && document.activeElement === canvas) startScan(was && performance.now() - heldSince >= ASK);
});

canvas.addEventListener('pointerdown', (e) => {
  if (screen !== 'play') return;
  otherWays = true;
  oneSwitch = false;
  canvas.setPointerCapture(e.pointerId);
  press(`pointer:${e.pointerId}`, e.clientX > innerWidth / 2);
});
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(kind, (e) => release(`pointer:${e.pointerId}`));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
ui.addEventListener('pointerdown', () => { otherWays = true; oneSwitch = false; stopScan(); lastPress = performance.now(); });
addEventListener('pointermove', () => { if (screen === 'play' && !holding()) lastPress = performance.now() - 2500; });
addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  void wake();
  if (!document.hidden && watch?.over()) takenAway();
  if (!live) return;
  if (document.hidden) { parts.forEach((p) => (p.movement = null)); releaseAll(); keepNow(); void live.ctx.suspend(); } else void live.ctx.resume();
});
// A note still open when the page goes is closed, and the cloth written down.
addEventListener('pagehide', () => { parts.forEach((p) => (p.movement = null)); releaseAll(); keepNow(); });

// ---- what to do now ----

/** What was learnt, in a word: nobody should play by their head while thinking that they play by their hand. */
function learntBy(): string {
  const s = parts[0].sense;
  if (!s) return '';
  if (s.kind !== 'face') return S.by[s.kind][lang];
  const name = watch?.names[s.learnt.channel] ?? '';
  const where = (['brow', 'mouth', 'cheek', 'eye', 'nose', 'head'] as const).find((w) => name.startsWith(w) || (w === 'mouth' && name.startsWith('jaw')));
  return S.by[where ?? 'face'][lang];
}

function howNow(): string {
  if (oneSwitch && holding() && performance.now() - heldSince >= ASK) return S.letGo[lang];
  const lifts = events.filter((e) => e.kind === 'lift').length;
  const by = learntBy();
  const slow = slowFace ? ` ${S.slowFace[lang]}` : '';
  // Somebody who has just taught it their eyebrow needs no word about keys.
  if (by && !events.length) return `${by}${slow} ${S.nowYou[lang]}`;
  if (by && lifts < 4) return `${by}${slow}`;
  if (!events.length) return S.howTo[lang];
  if (oneSwitch) return lifts < 8 ? S.holdForButtons[lang] : '';
  return lifts < 4 ? S.holdOn[lang] : '';
}

// ---- the picture ----

function frame() {
  requestAnimationFrame(frame);
  // The pictures have stopped coming in the middle of a note: nothing else would ever close it.
  const clock = performance.now();
  if (watch && screen === 'play' && clock - seenAt > UNSEEN && parts.some((p) => p.movement?.open)) unseen();
  if (lost && !watch && !opening && screen === 'play' && clock - triedAt > ASK_AGAIN) { triedAt = clock; void reopen(lost); }
  feed();
  const px = Math.min(2, devicePixelRatio), W = Math.round(canvas.clientWidth * px), H = Math.round(canvas.clientHeight * px);
  if (screen === 'play' && live && !rested && performance.now() - begunAt > 600_000) {
    rested = true;
    live.sound.droneLevel(0.5);
    const how = ui.querySelector('#how');
    if (how) how.textContent = S.rest[lang];
  }
  const how = ui.querySelector('#how');
  if (how && !rested) {
    const want = howNow();
    if (how.textContent !== want) how.textContent = want;
  }
  ui.querySelector('.bar')?.classList.toggle('faded', performance.now() - Math.max(lastPress, lastSound) < 3000 && events.length > 0);
  if (document.body.classList.contains('dark')) return;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  g.fillStyle = ROOM;
  g.fillRect(0, 0, W, H);
  // A dot of madder for as long as the camera or the microphone is on.
  const dot = document.querySelector<HTMLElement>('#dot')!;
  dot.hidden = !watch;
  if (watch) dot.title = (watch.kind === 'camera' ? S.cameraOn : S.micOn)[lang];
  if (watch) dot.textContent = dot.title;
  const seen = ui.querySelector('#seen');
  if (seen) {
    const word = lost ? (lost === 'camera' ? S.cameraStopped : S.micStopped)[lang] : seeing === 'dark' ? S.dark[lang] : seeing === 'noFace' ? S.noFace[lang] : seeing === 'face' && screen === 'learn' ? S.faceSeen[lang] : '';
    if (seen.textContent !== word) seen.textContent = word;
  }
  stir *= 0.97;
  if (screen !== 'play' && screen !== 'first' && screen !== 'learn') return;
  const t = live ? now() : performance.now() / 1000, playing = screen === 'play';
  // Until the first note there is only warp; after it the cloth runs down to the strip of buttons.
  const fell = Math.round(H * (playing && events.length ? 0.34 : 1)), bottom = H - Math.round((ui.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0) * px);
  const w = Math.min(W, 560 * px), x = Math.round((W - w) / 2);
  const strings = live ? live.sound.plucked.map((at) => at - zero) : [-9, -9, -9, -9];
  // The unwoven threads go on to the floor, on either side of the cloth.
  drawWarp(g, W, H, px, strings, t, calm.matches, screen === 'learn' ? stir : 0);
  // "That is me": one thread of madder that goes up and down with them, from the first moment they are seen until
  // their first note.
  const mine = screen === 'learn' ? (phase === 'still' ? 0 : phase === 'move' ? mirrored : null) : playing && !events.length && parts[0].sense ? (parts[0].movement?.level ?? 0) : null;
  if (mine !== null) drawThread(g, W, H * 0.66 - H * 0.24 * mine, px);
  if (!playing || !events.length) return;
  const { figures, length } = weave(events, t);
  // With less motion asked for, the cloth moves only when a figure is finished, and then by the whole of it.
  const shown = calm.matches ? figures.filter((f) => !f.open) : figures;
  const cloth = { x, w, top: fell, bottom, speed: 70 * px, thread: Math.max(2, Math.round(2 * px)) };
  const woven = shown.reduce((n, f) => Math.max(n, f.parts[f.parts.length - 1].to), calm.matches ? 0 : length);
  drawCloth(g, cloth, shown, woven, together || events.some((e) => e.who === 1));
  drawBorder(g, cloth, woven);
  g.fillStyle = '#0000004d';
  g.fillRect(0, fell - px, W, 2 * px);
  // The notes that are open now: each lights its own thread from the top to the cloth, to be seen across a room,
  // and is wider the further the movement goes.
  const under = Math.round((ui.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0) * px);
  parts.forEach((p, who) => {
    const open = p.player?.note;
    if (!open) return;
    const cx = x + w * 0.08 + w * 0.84 * across(open);
    const wide = w * (0.05 + 0.11 * Math.max(0, Math.min(1, p.movement && !p.held.size ? p.movement.level : (p.loud - 0.4) / 0.6)));
    const dye = bright(who ? DYE.P : together ? DYE.S : DYE[open[0]]);
    const top = Math.min(under, fell / 2);
    const fade = g.createLinearGradient(0, top, 0, fell);
    fade.addColorStop(0, `${dye}00`);
    fade.addColorStop(0.35, `${dye}cc`);
    fade.addColorStop(1, dye);
    g.fillStyle = fade;
    g.fillRect(cx - wide / 2, top, wide, fell - top);
    // Its two edges in cotton, so that it shows whatever its colour.
    g.fillStyle = PALE;
    g.fillRect(cx - wide / 2 - px, top + (fell - top) * 0.35, 2 * px, (fell - top) * 0.65);
    g.fillRect(cx + wide / 2 - px, top + (fell - top) * 0.35, 2 * px, (fell - top) * 0.65);
    g.fillRect(x, fell - 4 * px, w, 3 * px);
  });
}

render();
void document.fonts.ready.then(() => { if (screen === 'finished') render(); });
requestAnimationFrame(frame);
// Kept for use with no network after the first visit.
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('sw.js');
