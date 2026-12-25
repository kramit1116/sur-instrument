// The first forty lifts of each raga, a bar before each phrase, for somebody who knows the music to read.
//   npx vitest run --config tools/lines.config.ts
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { Line } from '../src/core/line';
import { RAGAS } from '../src/core/ragas';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

it('writes results/lines.txt', () => {
  const text = RAGAS.map((r) => {
    const line = new Line(r, seeded(7));
    const notes = Array.from({ length: 80 }, () => { const n = line.step(); return (line.fresh ? '| ' : '') + n; });
    return `${r.en}\n${notes.join(' ')}\n`;
  });
  writeFileSync('results/lines.txt', `Eighty lifts with no held note, as the program plays them ("." low, "'" high, | a new phrase). Not yet heard by a musician.\n\n${text.join('\n')}`);
});
