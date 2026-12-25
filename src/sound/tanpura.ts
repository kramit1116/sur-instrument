// One pluck of a tanpura string, as samples. Its shimmer (jivari) is the overtones blooming one after another.
export function pluck(rate: number, f: number, variant = 0, seconds = 6): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * seconds), out = new Float32Array(n), top = Math.min(32, Math.floor(7000 / f));
  for (let k = 1; k <= top; k++) {
    // No two variants alike: each partial starts, blooms and dies a little differently.
    const stir = Math.sin(k * 12.9898 + variant * 78.233);
    const w = (2 * Math.PI * f * k * (1 + 0.00012 * stir)) / rate, amp = k ** -0.55, decay = 0.38 + 0.045 * k;
    const bloom = (1.5 * (1 - k / top) ** 1.3 + 0.03) * (1 + 0.18 * stir), ph = k * 1.7 + variant * 2.1;
    const cw = 2 * Math.cos(w);
    let a = Math.sin(ph - w), b = Math.sin(ph);
    for (let i = 0; i < n; i++) {
      const t = i / rate, x = (t - bloom) / 0.55, c = cw * b - a;
      out[i] += amp * b * Math.exp(-decay * t) * (0.22 + Math.exp(-x * x));
      a = b; b = c;
    }
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] *= (Math.min(1, i / (0.012 * rate)) * Math.min(1, (n - i) / (0.3 * rate))) / peak;
  return out;
}
