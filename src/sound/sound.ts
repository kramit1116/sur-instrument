// The drone and the voices. Everything is scheduled by time, so the same graph plays live and renders offline.
import { pluck } from './tanpura';

export const SA = { low: 164.81, middle: 207.65, high: 261.63 };
/** Nothing is ever louder than this: -6 dBFS. */
export const CEILING = 0.5;

export interface Voice {
  /** Go to a note. A lift from silence starts on it; otherwise the voice slides there. */
  note(ratio: number, how: 'lift' | 'glide', when: number, slow?: boolean): void;
  /** How far the movement is open, 0 to 1. Zero closes the note. */
  level(v: number, when: number): void;
}

export interface Sound {
  voices: [Voice, Voice];
  /** Schedule the drone's plucks up to this time. */
  drone(until: number): void;
  /** When each of the four strings last sounded, for the picture. */
  plucked: number[];
  /** Quieter, for when somebody should rest. */
  droneLevel(v: number): void;
}

export interface Options { sa?: number; /** The first string is Ma in a raga without Pa. */ ma?: boolean; random?: () => number; voices?: boolean; drone?: boolean }

/** A curve that is straight until it nears the ceiling and never passes it. */
function ceiling() {
  const n = 4097, curve = new Float32Array(n), knee = 0.34, room = CEILING - knee - 0.005;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    curve[i] = Math.sign(x) * (a <= knee ? a : knee + room * Math.tanh((a - knee) / room));
  }
  return curve;
}

export function makeSound(ctx: BaseAudioContext, { sa = SA.middle, ma = false, random = Math.random, voices = true, drone = true }: Options = {}): Sound {
  const limit = ctx.createWaveShaper();
  limit.curve = ceiling();
  limit.connect(ctx.destination);
  const out = ctx.createGain();
  out.connect(limit);

  // A small room, made of noise that dies away.
  const wet = ctx.createConvolver(), len = Math.floor(2.4 * ctx.sampleRate), room = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 7;
  for (const c of [0, 1]) {
    const d = room.getChannelData(c);
    let y = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      y += 0.35 * (seed / 1073741823.5 - 1 - y);
      d[i] = y * Math.exp((-5.5 * i) / len);
    }
  }
  wet.buffer = room;
  const send = ctx.createGain();
  send.gain.value = 0.3;
  send.connect(wet).connect(out);

  // ---- the drone ----
  const low = ctx.createGain();
  // The drone comes in gently and stays under the voice.
  low.gain.setValueAtTime(0, 0);
  low.gain.setTargetAtTime(0.16, 0, 0.5);
  low.connect(out);
  low.connect(send);
  const strings = [ma ? 2 / 3 : 3 / 4, 1, 1.0012, 1 / 2].map((r, s) =>
    (drone ? [0, 1, 2] : []).map((v) => {
      const data = pluck(ctx.sampleRate, sa * r, v + 3 * s), b = ctx.createBuffer(1, data.length, ctx.sampleRate);
      b.copyToChannel(data, 0);
      return b;
    }));
  const plucked = [-9, -9, -9, -9];
  let due = 0.05, round = 0;
  function play(until: number) {
    if (!drone) return;
    while (due < until) {
      const s = round % 4, source = ctx.createBufferSource(), hand = ctx.createGain();
      source.buffer = strings[s][Math.floor(random() * 3)];
      // The hand is never twice the same.
      hand.gain.value = 0.85 + 0.3 * random();
      source.connect(hand).connect(low);
      source.start(due);
      plucked[s] = due;
      due += (s === 3 ? 1.6 : 1.15) * (0.97 + 0.06 * random());
      round++;
    }
  }

  // ---- the voices ----
  // One voice each that never stops and starts, only opens and closes: so notes join, and nothing strikes.
  function voice(partials: number[], octave: number, dark: number, bright: number): Voice {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length + 1), Float32Array.from([0, ...partials])));
    osc.frequency.value = sa * octave;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = dark;
    soft.Q.value = 0.3;
    const mouth = ctx.createGain();
    mouth.gain.value = 0;
    // The sway of a held note.
    const lfo = ctx.createOscillator(), deep = ctx.createGain();
    lfo.frequency.value = 4.8;
    deep.gain.value = 0;
    lfo.connect(deep).connect(osc.detune);
    lfo.start();
    osc.connect(soft).connect(mouth);
    mouth.connect(out);
    mouth.connect(send);
    osc.start();
    let open = false;
    return {
      note(ratio, how, when, slow = false) {
        const f = sa * octave * ratio;
        osc.frequency.cancelScheduledValues(when);
        if (how === 'lift' && !open) osc.frequency.setValueAtTime(f, when);
        else osc.frequency.setTargetAtTime(f, when, how === 'glide' ? 0.09 : 0.03);
        deep.gain.cancelScheduledValues(when);
        deep.gain.setTargetAtTime(0, when, 0.04);
        lfo.frequency.setValueAtTime(slow ? 2.2 : 4.8, when);
        deep.gain.setTargetAtTime(slow ? 9 : 7, when + 0.7, 0.4);
      },
      level(v, when) {
        open = v > 0;
        mouth.gain.setTargetAtTime(open ? 0.09 + 0.13 * Math.min(1, v) : 0, when, open ? 0.055 : 0.12);
        soft.frequency.setTargetAtTime(dark + bright * Math.min(1, Math.max(0, v)), when, 0.06);
      },
    };
  }
  const silent: Voice = { note() {}, level() {} };
  return {
    voices: voices
      ? [
          // Between a reed and somebody humming.
          voice([1, 0.62, 0.34, 0.22, 0.12, 0.08, 0.04, 0.025], 1, 700, 2300),
          // The second: lower and woodier.
          voice([1, 0.2, 0.55, 0.1, 0.3, 0.05, 0.14, 0.03, 0.06], 0.5, 600, 1500),
        ]
      : [silent, silent],
    drone: play,
    plucked,
    droneLevel: (v) => low.gain.setTargetAtTime(0.16 * v, ctx.currentTime, 1.5),
  };
}
