// Tests für Engine, Fälle und Rangliste. Aufruf: tools/test.sh
import { PUZZLES } from '../js/puzzles.js';
import { OBJECT_TYPES, binaryHolds, buildModel, clueText, compileClues, countSolutions, isBinary, isCorrect, logicSolve, murdererOf, unaryHolds, victimIndex } from '../js/engine.js';
import { FURNITURE_SPRITE, avatar, furniture, mixColor } from '../js/art.js';
import { esc, formatTime } from '../js/format.js';
import * as store from '../js/storage.js';

let failures = 0;
let checks = 0;
function check(ok, label) {
  checks++;
  if (!ok) {
    failures++;
    print(`  ✗ ${label}`);
  }
}

// --- Fälle -----------------------------------------------------------------
const ids = new Set();
for (const p of PUZZLES) {
  const tag = `Fall ${p.number}`;
  const n = p.size;
  const m = buildModel(p);
  check(!ids.has(p.id), `${tag}: ID ${p.id} doppelt`);
  ids.add(p.id);
  check(p.layout.length === n && p.layout.every(row => row.length === n), `${tag}: Grundriss hat falsche Größe`);
  check(p.objects.length === n && p.objects.every(row => row.length === n), `${tag}: Möbelplan hat falsche Größe`);
  check(p.objects.join('').split('').every(o => o === '.' || OBJECT_TYPES[o]), `${tag}: unbekanntes Möbelstück`);
  check(m.roomIds.every(id => p.rooms[id]?.name && p.rooms[id]?.at), `${tag}: Raum ohne Namen`);
  check(new Set(Object.values(p.rooms).map(r => r.name)).size === m.roomIds.length, `${tag}: Raumname doppelt`);
  check(p.people.length === n, `${tag}: ${p.people.length} Personen statt ${n}`);
  check(p.people.filter(x => x.victim).length === 1, `${tag}: nicht genau ein Opfer`);
  const initials = p.people.map(x => x.name[0]).join('');
  check(initials === `${'ABCDEFG'.slice(0, n - 1)}O`, `${tag}: Anfangsbuchstaben ${initials} statt A, B, C … und Opfer O`);
  check(p.people[n - 1].victim, `${tag}: Opfer steht nicht am Ende`);
  check(p.people.every(x => x.look === 'f' || x.look === 'm'), `${tag}: Person ohne Aussehen (look)`);

  const sol = p.solution;
  check(sol.every(x => m.occupiable[x]), `${tag}: Lösung steht auf einem Hindernis`);
  check(new Set(sol.map(x => Math.floor(x / n))).size === n, `${tag}: Reihen doppelt belegt`);
  check(new Set(sol.map(x => x % n)).size === n, `${tag}: Spalten doppelt belegt`);

  for (const clue of p.clues) {
    let holds;
    if (clue.t === 'alone') holds = sol.every((y, q) => q === clue.p || m.room[y] !== m.room[sol[clue.p]]);
    else if (isBinary(clue)) holds = binaryHolds(m, clue, sol[clue.p], sol[clue.q]);
    else holds = unaryHolds(m, clue, sol[clue.p]);
    const text = clueText(p, clue);
    check(holds, `${tag}: Hinweis falsch – ${text}`);
    check(!/undefined|NaN/.test(text), `${tag}: Hinweistext kaputt – ${text}`);
  }
  check(p.people.every((_, i) => p.clues.some(c => c.p === i)), `${tag}: Person ohne Hinweis`);

  const v = victimIndex(p);
  check(p.murderer >= 0 && p.murderer !== v, `${tag}: kein gültiger Mörder`);
  check(murdererOf(m, p, sol) === p.murderer, `${tag}: Mörder passt nicht zur Lösung`);
  check(!p.clues.some(c => c.p === p.murderer && c.t === 'room'), `${tag}: Raum des Mörders wird direkt verraten`);
  check(!p.clues.some(c => c.t === 'sameRoom' && (c.p === v || c.q === v)), `${tag}: „selber Raum wie das Opfer“ verrät den Mörder`);

  const compiled = compileClues(m, p.clues, n);
  const found = countSolutions(m, compiled);
  check(found.count === 1, `${tag}: ${found.count} Lösungen statt genau einer`);
  check(found.first && found.first.every((x, i) => x === sol[i]), `${tag}: gefundene Lösung weicht ab`);
  check(logicSolve(m, compiled).solved, `${tag}: nicht ohne Raten lösbar`);

  check(isCorrect(p, sol, p.murderer), `${tag}: richtige Lösung wird abgelehnt`);
  const wrongSuspect = p.people.findIndex((x, i) => !x.victim && i !== p.murderer);
  check(!isCorrect(p, sol, wrongSuspect), `${tag}: falscher Verdächtiger wird akzeptiert`);
  const swapped = sol.slice();
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  check(!isCorrect(p, swapped, p.murderer), `${tag}: vertauschte Personen werden akzeptiert`);
}

// --- Fallsammlung ----------------------------------------------------------
const LEVELS = ['Einsteiger', 'Leicht', 'Mittel', 'Schwer'];
check(PUZZLES.length >= 100, `nur ${PUZZLES.length} Fälle`);
check(PUZZLES.every((p, i) => p.number === i + 1), 'Fallnummern nicht fortlaufend');
check(PUZZLES.every((p, i) => i === 0 || LEVELS.indexOf(p.difficulty) >= LEVELS.indexOf(PUZZLES[i - 1].difficulty)), 'Fälle nicht nach Schwierigkeit sortiert');
check(new Set(PUZZLES.map(p => p.title)).size === PUZZLES.length, 'Titel doppelt');
check(new Set(PUZZLES.map(p => p.people.at(-1).name)).size === PUZZLES.length, 'Opfername doppelt');
// Ranglisten hängen an diesen IDs – die ersten 18 Fälle dürfen nie verschwinden.
for (let k = 1; k <= 18; k++) check(ids.has(`fall-${String(k).padStart(2, '0')}`), `ursprünglicher Fall fall-${k} fehlt`);

// --- Grafiken --------------------------------------------------------------
for (const o of Object.keys(OBJECT_TYPES)) {
  check(FURNITURE_SPRITE.includes(`<symbol id="f-${o}"`), `Möbelsymbol für ${o} fehlt`);
  check(furniture(o).includes(`href="#f-${o}"`), `furniture(${o}) verweist nicht auf das Symbol`);
}
const usedGradients = [...FURNITURE_SPRITE.matchAll(/url\(#([\w-]+)\)/g)].map(m => m[1]);
check(usedGradients.every(id => FURNITURE_SPRITE.includes(`id="${id}"`)), 'Möbel verweisen auf fehlenden Farbverlauf');
const everyone = PUZZLES.flatMap(p => p.people);
check(everyone.every(x => /^<svg[^>]*viewBox="0 0 100 100"/.test(avatar(x, '#e0565b'))), 'Porträt ist kein SVG');
check(everyone.every(x => !/undefined|NaN/.test(avatar(x, '#e0565b') + avatar(x, '#e0565b', { crop: true }))), 'Porträt enthält kaputte Werte');
check(avatar(everyone[0], '#e0565b') === avatar(everyone[0], '#e0565b'), 'Porträt ist nicht stabil');
check(avatar({ name: 'Anna', look: 'f' }, '#e0565b') !== avatar({ name: 'Bruno', look: 'm' }, '#e0565b'), 'verschiedene Namen ergeben gleiches Gesicht');
check(mixColor('#000000', '#ffffff', 0.5) === '#808080', 'mixColor');

// --- Formatierung ----------------------------------------------------------
check(formatTime(0) === '0:00,0', 'formatTime(0)');
check(formatTime(125_349) === '2:05,3', 'formatTime(125349)');
check(formatTime(3_725_000) === '1:02:05,0', 'formatTime über eine Stunde');
check(esc('<b>"Anna" & Co</b>') === '&lt;b&gt;&quot;Anna&quot; &amp; Co&lt;/b&gt;', 'esc');

// --- Rangliste -------------------------------------------------------------
const memory = new Map();
globalThis.localStorage = {
  getItem: k => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
};
check(store.getEntries('x').length === 0, 'leere Rangliste');
check(store.addEntry('x', { name: 'Anna', totalMs: 90_000 }).rank === 1, 'erster Eintrag ist Platz 1');
check(store.addEntry('x', { name: 'Ben', totalMs: 60_000 }).rank === 1, 'schnellere Zeit wird Platz 1');
check(store.addEntry('x', { name: 'Cem', totalMs: 120_000 }).rank === 3, 'langsamste Zeit ist Platz 3');
check(store.getEntries('x').map(e => e.name).join() === 'Ben,Anna,Cem', 'Reihenfolge nach Zeit');
check(store.bestEntry('x').name === 'Ben', 'Bestzeit');
check(store.getEntries('y').length === 0, 'Ranglisten sind pro Fall getrennt');
store.clearEntries('x');
check(store.getEntries('x').length === 0, 'Rangliste löschen');
memory.set('mordsraetsel.leaderboard.v1', '{kaputt');
check(store.getEntries('x').length === 0, 'kaputter Speicher führt nicht zum Absturz');
store.setPrefs({ names: ['Anna'] });
store.setPrefs({ mode: 'multi' });
check(store.getPrefs().names[0] === 'Anna' && store.getPrefs().mode === 'multi', 'Einstellungen zusammenführen');

print(`${PUZZLES.length} Fälle, ${checks} Prüfungen, ${failures} Fehler`);
if (failures) throw new Error(`${failures} Prüfung(en) fehlgeschlagen`);
