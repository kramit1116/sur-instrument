// The tanpura and the voice, made here. Sa is given in Hz.
export function pluck(rate, f, seconds = 6) {
  // Jivari: the bridge makes the high partials bloom one after another, from the top down.
  const n = Math.floor(rate * seconds), out = new Float32Array(n), top = Math.min(32, Math.floor(7000 / f));
  for (let k = 1; k <= top; k++) {
    const w = (2 * Math.PI * f * k) / rate, amp = k ** -0.55, bloom = 1.5 * (1 - k / top) ** 1.3 + 0.03, decay = 0.38 + 0.045 * k, ph = k * 1.7;
    const cw = 2 * Math.cos(w); let a = Math.sin(ph - w), b = Math.sin(ph);
    for (let i = 0; i < n; i++) { const t = i / rate, x = (t - bloom) / 0.55; const c = cw * b - a; out[i] += amp * b * Math.exp(-decay * t) * (0.22 + Math.exp(-x * x)); a = b; b = c; }
  }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / (0.012 * rate)) * Math.min(1, (n - i) / (0.3 * rate)) / peak;
  return out;
}
export function instrument(ctx, sa = 207.65) {
  const out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
  const wet = ctx.createConvolver(), len = Math.floor(2.4 * ctx.sampleRate), room = ctx.createBuffer(2, len, ctx.sampleRate); let s = 7;
  for (const c of [0, 1]) { const d = room.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; y += 0.35 * ((s / 1073741823.5 - 1) - y); d[i] = y * Math.exp((-5.5 * i) / len); } }
  wet.buffer = room; const send = ctx.createGain(); send.gain.value = 0.35; send.connect(wet).connect(out);
  const strings = [0.75, 1, 1, 0.5].map((r) => { const d = pluck(ctx.sampleRate, sa * r), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); return b; });
  const drone = ctx.createGain(); drone.gain.value = 0.15; drone.connect(out); drone.connect(send);
  // The voice: a soft reed, a little breath; one voice that never stops, only opens and closes, so notes join.
  const harm = [0, 1, 0.62, 0.34, 0.22, 0.12, 0.08, 0.04, 0.025], osc = ctx.createOscillator();
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(9), Float32Array.from(harm)));
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 700; soft.Q.value = 0.3;
  const mouth = ctx.createGain(); mouth.gain.value = 0; osc.frequency.value = sa;
  const lfo = ctx.createOscillator(), deep = ctx.createGain(); lfo.frequency.value = 4.8; deep.gain.value = 0; lfo.connect(deep).connect(osc.detune); lfo.start();
  osc.connect(soft).connect(mouth); mouth.connect(out); mouth.connect(send); osc.start();
  return {
    pluck(i, when) { const n = ctx.createBufferSource(); n.buffer = strings[i % 4]; n.connect(drone); n.start(when); },
    note(ratio, how, when, sounding) {
      osc.frequency.cancelScheduledValues(when);
      if (how === 'lift' && !sounding) osc.frequency.setValueAtTime(sa * ratio, when);
      else osc.frequency.setTargetAtTime(sa * ratio, when, how === 'glide' ? 0.1 : 0.035);
      deep.gain.cancelScheduledValues(when); deep.gain.setTargetAtTime(0, when, 0.05); deep.gain.setTargetAtTime(11, when + 0.7, 0.4);
    },
    /** How far the movement is open, 0 to 1: louder and brighter with it. */
    level(v, when) { mouth.gain.setTargetAtTime(v <= 0 ? 0 : 0.1 + 0.16 * v, when, v <= 0 ? 0.13 : 0.03); soft.frequency.setTargetAtTime(700 + 2300 * v, when, 0.06); },
  };
}
