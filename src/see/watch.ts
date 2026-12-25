// The camera and the microphone as senses. Nothing seen or heard here is kept or sent anywhere: each moment is
// turned into a few numbers and thrown away.
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import type { Frame } from '../core/sense';

export interface Moment extends Frame { dark?: boolean; stir: number }
export interface Watch {
  kind: 'camera' | 'breath';
  /** Fetch and start the face model. False if it could not be: the picture alone is watched then. */
  loadFace(): Promise<boolean>;
  start(each: (m: Moment) => void): void;
  stop(): void;
}

const W = 64, H = 48;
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
  let face: FaceLandmarker | null = null, running = false, at = 0, before: Float32Array | null = null;

  function moment(): Moment {
    g.drawImage(video, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, picture = new Float32Array(W * H);
    let sum = 0, stir = 0;
    for (let i = 0; i < picture.length; i++) {
      picture[i] = 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2];
      sum += picture[i];
      if (before) stir += Math.abs(picture[i] - before[i]);
    }
    before = picture;
    const m: Moment = { picture, dark: sum / picture.length < 40, stir: Math.min(1, stir / picture.length / 8) };
    if (face) {
      // The model wants each time to be later than the last.
      at = Math.max(at + 1, performance.now());
      const found = face.detectForVideo(video, at), shapes = found.faceBlendshapes?.[0]?.categories;
      const turn = found.facialTransformationMatrixes?.[0]?.data;
      if (shapes && turn) {
        // Blinks and glances come by themselves, so they are not listened to.
        const moves = shapes.filter((s) => !/^(_neutral|eyeBlink|eyeLook)/.test(s.categoryName)).map((s) => s.score);
        // How the head is turned, nodded and tilted, in radians.
        m.face = [...moves, Math.atan2(turn[8], turn[10]), Math.atan2(turn[9], turn[10]), Math.atan2(turn[1], turn[0])];
      } else m.face = null;
    }
    return m;
  }

  return {
    kind: 'camera',
    async loadFace() {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const files = await vision.FilesetResolver.forVisionTasks(wasmAt());
        face = await vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: new URL('models/face_landmarker.task', document.baseURI).href, delegate: 'CPU' },
          runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
        });
        return true;
      } catch (e) {
        console.warn('the face model did not start', e);
        return false;
      }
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
  let timer = 0;
  return {
    kind: 'breath',
    loadFace: () => Promise.resolve(false),
    start(each) {
      timer = window.setInterval(() => {
        ear.getFloatFrequencyData(bins);
        // A breath is a hiss above the drone: the power above 2 kHz, in decibels, as 0 to 1.
        let power = 0;
        for (let i = from; i < bins.length; i++) power += 10 ** (Math.max(-100, bins[i]) / 10);
        const breath = Math.max(0, Math.min(1, (10 * Math.log10(power + 1e-12) + 90) / 70));
        each({ breath, stir: breath });
      }, 33);
    },
    stop() {
      clearInterval(timer);
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
