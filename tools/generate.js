// Erzeugt js/puzzles.js. Aufruf über tools/generate.sh (JavaScriptCore).
import { THEMES, VICTIMS, generateCase, victimName } from '../js/generator.js';

const SPECS = [
  { size: 5, profile: 'einsteiger', difficulty: 'Einsteiger', count: 15 },
  { size: 6, profile: 'leicht', difficulty: 'Leicht', count: 30 },
  { size: 7, profile: 'mittel', difficulty: 'Mittel', count: 30 },
  { size: 8, profile: 'schwer', difficulty: 'Schwer', count: 25 },
];

// Die ersten 18 Fälle stammen aus der ersten Version. Sie behalten ID, Seed, Schauplatz
// und Opfer, damit gespeicherte Bestzeiten weiter zum selben Rätsel gehören.
const LEGACY = { Einsteiger: [1, 2, 3], Leicht: [4, 5, 6, 7, 8], Mittel: [9, 10, 11, 12, 13], Schwer: [14, 15, 16, 17, 18] };
const legacyCase = n => ({ seq: n, theme: THEMES[(n - 1) % 6], titleIndex: Math.floor((n - 1) / 6) % 3, victim: VICTIMS[n - 1] });

// Neue Fälle: jeder Titel genau einmal, Schauplätze reihum.
const freshSlots = [];
for (let ti = 0; ti < 10; ti++) {
  for (let th = 0; th < THEMES.length; th++) if (!(th < 6 && ti < 3)) freshSlots.push([th, ti]);
}
const usedVictims = new Set(VICTIMS);
let victimCounter = 0;
function nextVictim() {
  let name;
  do name = victimName(victimCounter++); while (usedVictims.has(name));
  usedVictims.add(name);
  return name;
}

const puzzles = [];
let seq = 18;
let number = 0;
for (const spec of SPECS) {
  for (let k = 0; k < spec.count; k++) {
    number++;
    let c;
    if (k < LEGACY[spec.difficulty].length) {
      c = legacyCase(LEGACY[spec.difficulty][k]);
    } else {
      const [th, ti] = freshSlots.shift();
      c = { seq: ++seq, theme: THEMES[th], titleIndex: ti, victim: nextVictim() };
    }
    const id = `fall-${String(c.seq).padStart(2, '0')}`;
    const title = c.theme.titles[c.titleIndex];
    let seed = c.seq * 7919;
    let res;
    while (!(res = generateCase({ ...spec, seed, theme: c.theme, title, variant: c.titleIndex, id, number, victim: c.victim }))) seed++;
    puzzles.push(res.puzzle);
    print(`Fall ${String(number).padStart(3)} (${id}): ${spec.difficulty.padEnd(10)} ${spec.size}×${spec.size}  ${String(res.puzzle.clues.length).padStart(2)} Hinweise  Seed ${seed}  ${title} · ${c.theme.place}`);
  }
}

// Eine Zeile pro Fall hält die Datei klein (lädt schneller auf dem Handy).
const header = '// Automatisch erzeugt von tools/generate.sh – nicht von Hand bearbeiten.\n';
writeFile('js/puzzles.js', `${header}export const PUZZLES = [\n${puzzles.map(p => JSON.stringify(p)).join(',\n')}\n];\n`);
print(`${puzzles.length} Fälle nach js/puzzles.js geschrieben.`);
