// The camera and the microphone as senses. Nothing seen or heard here is kept or sent anywhere: each moment is
// turned into a few numbers and thrown away.
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { BLOCK, HIGH, WIDE, shrink } from '../core/learn';
import type { Frame } from '../core/sense';

/** `faces` are those in view from left to right, each with where it is (0 to 1) and how large; `face` is the largest. */
export interface Seen { x: number; size: number; values: number[] }
/** `blank` is a picture with nothing in it at all, as a camera that has been taken away may give. */
export interface Moment extends Frame { dark?: boolean; blank?: boolean; stir: number; faces?: Seen[] }
export interface Watch {
  kind: 'camera' | 'breath';
  /** Fetch and start the face model, once. False if it could not be: the picture alone is watched then. */
  loadFace(): Promise<boolean>;
  /** Stop the face model, when what is watched does not need it. */
  dropFace(): void;
  /** What each number of a face stands for, in order. */
  names: string[];
  /** Look for two faces, or for one, which costs less. */
  pair(on: boolean): Promise<void>;
  start(each: (m: Moment) => void): void;
  stop(): void;
  /** The camera or microphone has been taken away, by a call, another program or a plug. */
  over(): boolean;
  /** Say when that happens. Not said for our own `stop`. */
  onOver(then: () => void): void;
}

const ends = (stream: MediaStream) => ({
  over: () => stream.getTracks().some((t) => t.readyState === 'ended'),
  onOver: (then: () => void) => stream.getTracks().forEach((t) => t.addEventListener('ended', then, { once: true })),
});

const W = WIDE * BLOCK, H = HIGH * BLOCK;
const wasmAt = () => (import.meta.env.DEV ? '/node_modules/@mediapipe/tasks-vision/wasm' : new URL('mediapipe', document.baseURI).href);

export async function openCamera(): Promise<Watch> {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 60 }, facingMode: 'user' }, audio: false });
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const g = small.getContext('2d', { willReadFrequently: true })!;
  // Each putting away is counted, so that a model that arrives after one is not kept running.
  let face: FaceLandmarker | null = null, dropped = 0, running = false, at = 0, before: Float32Array | null = null;
  const names: string[] = [];

  function moment(): Moment {
    g.drawImage(video, 0, 0, W, H);
    const picture = shrink(g.getImageData(0, 0, W, H).data);
    let sum = 0, stir = 0;
    for (let i = 0; i < picture.length; i++) {
      sum += picture[i];
      if (before) stir += Math.abs(picture[i] - before[i]);
    }
    before = picture;
    const m: Moment = { picture, dark: sum / picture.length < 40, blank: sum / picture.length < 3, stir: Math.min(1, stir / picture.length / 8) };
    if (face) {
      // The model wants each time to be later than the last.
      at = Math.max(at + 1, performance.now());
      const found = face.detectForVideo(video, at);
      m.faces = (found.faceBlendshapes ?? []).flatMap((one, i) => {
        const turn = found.facialTransformationMatrixes?.[i]?.data, points = found.faceLandmarks?.[i];
        if (!turn || !points?.length) return [];
        // Blinks and glances come by themselves, so they are not listened to.
        const kept = one.categories.filter((s) => !/^(_neutral|eyeBlink|eyeLook)/.test(s.categoryName)), moves = kept.map((s) => s.score);
        if (!names.length) names.push(...kept.map((s) => s.categoryName), 'head', 'head', 'head');
        const xs = points.map((p) => p.x), size = Math.max(...xs) - Math.min(...xs);
        // How the head is turned, nodded and tilted, in radians.
        return [{ x: xs.reduce((a, b) => a + b) / xs.length, size, values: [...moves, Math.atan2(turn[8], turn[10]), Math.atan2(turn[9], turn[10]), Math.atan2(turn[1], turn[0])] }];
      }).sort((a, b) => a.x - b.x);
      m.face = [...m.faces].sort((a, b) => b.size - a.size)[0]?.values ?? null;
    }
    return m;
  }

  return {
    ...ends(stream),
    kind: 'camera',
    names,
    async loadFace() {
      if (face) return true;
      const asked = dropped;
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const files = await vision.FilesetResolver.forVisionTasks(wasmAt());
        const made = await vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: new URL('models/face_landmarker.task', document.baseURI).href, delegate: 'CPU' },
          runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
        });
        if (asked !== dropped || face) made.close();
        else face = made;
        return true;
      } catch (e) {
        console.warn('the face model did not start', e);
        return false;
      }
    },
    dropFace() {
      dropped++;
      face?.close();
      face = null;
    },
    async pair(on) {
      await face?.setOptions({ numFaces: on ? 2 : 1 });
    },
    start(each) {
      running = true;
      // The newest picture only: the next is asked for when this one is done with.
      const next = () => {
        if (!running) return;
        const go = () => { if (!running) return; each(moment()); next(); };
        if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(go);
        else setTimeout(go, 33);
      };
      next();
    },
    stop() {
      running = false;
      stream.getTracks().forEach((t) => t.stop());
      dropped++;
      face?.close();
      face = null;
    },
  };
}

export async function openBreath(ctx: AudioContext): Promise<Watch> {
  // As the air arrives: nothing cleaned up, or a breath would be cleaned away.
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
  const ear = ctx.createAnalyser();
  ear.fftSize = 1024;
  ear.smoothingTimeConstant = 0.3;
  const source = ctx.createMediaStreamSource(stream);
  source.connect(ear);
  const bins = new Float32Array(ear.frequencyBinCount), from = Math.ceil((2000 / ctx.sampleRate) * ear.fftSize);
  // A microphone may click as it opens, and that is nobody's breath.
  let timer = 0, settling = 10;
  return {
    ...ends(stream),
    kind: 'breath',
    names: [],
    loadFace: () => Promise.resolve(false),
    dropFace: () => {},
    pair: () => Promise.resolve(),
    start(each) {
      timer = window.setInterval(() => {
        ear.getFloatFrequencyData(bins);
        // A breath is a hiss above the drone: the power above 2 kHz, in decibels, as 0 to 1.
        let power = 0;
        for (let i = from; i < bins.length; i++) power += 10 ** (Math.max(-100, bins[i]) / 10);
        const breath = Math.max(0, Math.min(1, (10 * Math.log10(power + 1e-12) + 90) / 70));
        if (settling > 0) settling--;
        else each({ breath, stir: breath });
      }, 33);
    },
    stop() {
      clearInterval(timer);
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
