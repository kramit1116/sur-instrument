// A raga as two ladders (its way up and its way down) and its resting notes. "." = the low octave, "'" = the high one.
// Capital M is teevra Ma, m shuddha; small r g d n are komal. Ratios are to Sa, tuned to sound still over the drone.
export const RATIO = { S: 1, r: 16 / 15, R: 9 / 8, g: 6 / 5, G: 5 / 4, m: 4 / 3, M: 45 / 32, P: 3 / 2, d: 8 / 5, D: 5 / 3, n: 9 / 5, N: 15 / 8 };
export const ratio = (x) => RATIO[x[0]] * (x[1] === '.' ? 0.5 : x[1] === "'" ? 2 : 1);
export const RAGAS = {
  yaman: { up: "D. N. S R G M P D N S' R' G'", down: "G' R' S' N D P M G R S N. D.", rest: "S G P N. S'" },
  bhoopali: { up: "P. D. S R G P D S' R' G'", down: "G' R' S' D P G R S D. P.", rest: "S G P S' D." },
  desh: { up: "P. N. S R m P N S'", down: "S' n D P m G R G S n. D. P.", rest: "S R P S' P." },
};
for (const r of Object.values(RAGAS)) for (const k of ['up', 'down', 'rest']) r[k] = r[k].split(' ');

/** Each lift takes one step. The line sets out for a resting note, gets there, and chooses another: low first, then higher, then home. */
export class Line {
  constructor(raga, random) { this.r = raga; this.rnd = random; this.i = raga.up.indexOf('S'); this.dir = 'up'; this.phrase = 0; this.first = true; this.goal = 'S'; }
  get note() { return this.r[this.dir][this.i]; }
  resting() { return this.r.rest.includes(this.note); }
  choose() {
    // Twelve phrases make one arc. The roof rises and comes down again.
    const at = this.phrase++ % 12, roof = [1.3, 1.3, 1.55, 1.55, 1.7, 2.1, 2.3, 2.1, 1.7, 1.55, 1.3, 1][at];
    const all = this.r.rest.filter((x) => ratio(x) <= roof && x !== this.note);
    this.goal = at === 11 && this.note !== 'S' ? 'S' : all[Math.floor(this.rnd() * all.length)] ?? 'S';
    // Now and then go one step past it and come back.
    this.past = this.rnd() < 0.45;
  }
  step() {
    if (this.first) { this.first = false; return this.note; }
    if (this.note === this.goal && !this.past) this.choose();
    if (this.note === this.goal && this.past) { this.past = false; return this.move(this.want ?? 'up'); }
    return this.move(ratio(this.goal) > ratio(this.note) ? 'up' : 'down');
  }
  move(want) {
    this.want = want;
    if (want !== this.dir) { // turn only on a note that both ways have
      const j = this.r[want].lastIndexOf(this.note);
      if (j >= 0 && j < this.r[want].length - 1) { this.dir = want; this.i = j; }
    }
    return this.on();
  }
  on() { // at the end of a ladder, turn
    if (this.i >= this.r[this.dir].length - 1) { const n = this.note; this.dir = this.dir === 'up' ? 'down' : 'up'; this.i = this.r[this.dir].indexOf(n); }
    this.i++;
    return this.note;
  }
  /** Held long: the note glides on to the next resting note. Null when it is there. */
  settle() {
    if (this.resting()) { this.goal = this.note; this.past = false; return null; }
    return this.on();
  }
}
