// Mordsrätsel – Regeln, Hinweise und Löser.
// Reines ES-Modul ohne DOM: läuft im Browser und in JavaScriptCore (tools/, tests/).
//
// Ein Fall ist ein n×n-Grundriss mit Räumen und Möbeln. n Personen (n-1 Verdächtige
// und das Opfer) stehen so, dass in jeder Reihe und jeder Spalte genau eine Person ist.
// Der Mörder ist die einzige Person, die mit dem Opfer allein in einem Raum war.

export const OBJECT_TYPES = {
  c: { name: 'Stuhl', dat: 'einem Stuhl', neg: 'keinen Stuhl', occupiable: true },
  r: { name: 'Teppich', dat: 'einem Teppich', neg: 'keinen Teppich', occupiable: true },
  t: { name: 'Tisch', dat: 'einem Tisch', neg: 'keinen Tisch', occupiable: false },
  p: { name: 'Pflanze', dat: 'einer Pflanze', neg: 'keine Pflanze', occupiable: false },
  s: { name: 'Regal', dat: 'einem Regal', neg: 'kein Regal', occupiable: false },
};

export const COLUMN_LABELS = 'ABCDEFGH';

const BINARY_TYPES = new Set(['sameRoom', 'notSameRoom', 'above', 'left']);

export function buildModel(puzzle) {
  const n = puzzle.size;
  const cells = n * n;
  const room = [];
  const obj = [];
  const occupiable = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const o = puzzle.objects[r][c];
      room.push(puzzle.layout[r][c]);
      obj.push(o === '.' ? null : o);
      occupiable.push(o === '.' || OBJECT_TYPES[o].occupiable);
    }
  }
  const nbrs = [];
  const roomObjects = {};
  const roomCells = {};
  for (let i = 0; i < cells; i++) {
    // „Neben“ zählt nur innerhalb desselben Raums – durch Wände hindurch nicht.
    nbrs.push(orthogonal(n, i).filter(j => room[j] === room[i]));
    roomObjects[room[i]] ??= new Set();
    if (obj[i]) roomObjects[room[i]].add(obj[i]);
    (roomCells[room[i]] ??= []).push(i);
  }
  return { n, cells, room, obj, occupiable, nbrs, roomObjects, roomCells, roomIds: Object.keys(roomCells) };
}

export function orthogonal(n, i) {
  const r = Math.floor(i / n), c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

export const isBinary = clue => BINARY_TYPES.has(clue.t);

export function unaryHolds(m, clue, cell) {
  const r = Math.floor(cell / m.n), c = cell % m.n;
  const edge = r === 0 || c === 0 || r === m.n - 1 || c === m.n - 1;
  switch (clue.t) {
    case 'room': return m.room[cell] === clue.room;
    case 'notRoom': return m.room[cell] !== clue.room;
    case 'on': return m.obj[cell] === clue.obj;
    case 'floor': return m.obj[cell] === null;
    case 'beside': return m.nbrs[cell].some(j => m.obj[j] === clue.obj);
    case 'notBeside': return !m.nbrs[cell].some(j => m.obj[j] === clue.obj);
    case 'roomHas': return m.roomObjects[m.room[cell]].has(clue.obj);
    case 'roomLacks': return !m.roomObjects[m.room[cell]].has(clue.obj);
    case 'edge': return edge;
    case 'notEdge': return !edge;
    case 'row': return r === clue.row;
    case 'col': return c === clue.col;
    default: throw new Error(`Unbekannter Hinweis: ${clue.t}`);
  }
}

export function binaryHolds(m, clue, a, b) {
  switch (clue.t) {
    case 'sameRoom': return m.room[a] === m.room[b];
    case 'notSameRoom': return m.room[a] !== m.room[b];
    case 'above': return Math.floor(a / m.n) < Math.floor(b / m.n);
    case 'left': return a % m.n < b % m.n;
    default: throw new Error(`Unbekannter Hinweis: ${clue.t}`);
  }
}

// Zerlegt Hinweise in Einzelbedingungen (pro Person) und Paarbedingungen.
// „Allein in einem Raum“ wird zu „anderer Raum als jede andere Person“.
export function compileClues(m, clues, count) {
  const unary = Array.from({ length: count }, () => []);
  const binary = [];
  for (const clue of clues) {
    if (clue.t === 'alone') {
      for (let q = 0; q < count; q++) {
        if (q !== clue.p) binary.push({ a: clue.p, b: q, test: (x, y) => m.room[x] !== m.room[y] });
      }
    } else if (isBinary(clue)) {
      binary.push({ a: clue.p, b: clue.q, test: (x, y) => binaryHolds(m, clue, x, y) });
    } else {
      unary[clue.p].push(clue);
    }
  }
  return { count, unary, binary };
}

function initialDomains(m, compiled) {
  const domains = [];
  for (let p = 0; p < compiled.count; p++) {
    const d = [];
    for (let i = 0; i < m.cells; i++) {
      if (m.occupiable[i] && compiled.unary[p].every(clue => unaryHolds(m, clue, i))) d.push(i);
    }
    domains.push(d);
  }
  return domains;
}

// Streicht so lange unmögliche Felder, bis sich nichts mehr ändert. Nutzt nur
// Schlüsse, die auch ein Mensch zieht – kein Raten. false = Widerspruch.
function propagate(m, compiled, domains) {
  const { n } = m;
  const { count } = compiled;
  const rowOf = x => Math.floor(x / n);
  const colOf = x => x % n;
  const apart = (x, y) => rowOf(x) !== rowOf(y) && colOf(x) !== colOf(y);
  const narrow = (p, keep) => {
    const d = domains[p].filter(keep);
    if (d.length === domains[p].length) return false;
    domains[p] = d;
    return true;
  };
  let changed = true;
  while (changed) {
    changed = false;
    // Jede Reihe und jede Spalte braucht genau eine Person.
    for (const axis of [rowOf, colOf]) {
      for (let line = 0; line < n; line++) {
        let who = -1, hits = 0;
        for (let p = 0; p < count; p++) {
          if (domains[p].some(x => axis(x) === line)) { hits++; who = p; }
        }
        if (hits === 0) return false;
        if (hits === 1 && narrow(who, x => axis(x) === line)) changed = true;
      }
    }
    // Zwei Personen teilen nie Reihe oder Spalte.
    for (let p = 0; p < count; p++) {
      for (let q = 0; q < count; q++) {
        if (p !== q && narrow(p, x => domains[q].some(y => apart(x, y)))) changed = true;
      }
      if (!domains[p].length) return false;
    }
    for (const { a, b, test } of compiled.binary) {
      if (narrow(a, x => domains[b].some(y => apart(x, y) && test(x, y)))) changed = true;
      if (narrow(b, y => domains[a].some(x => apart(x, y) && test(x, y)))) changed = true;
      if (!domains[a].length || !domains[b].length) return false;
    }
  }
  return true;
}

export function logicSolve(m, compiled) {
  const domains = initialDomains(m, compiled);
  const ok = domains.every(d => d.length) && propagate(m, compiled, domains);
  return { ok, solved: ok && domains.every(d => d.length === 1), domains };
}

// Vollständige Suche – zählt Lösungen bis `limit`, um Eindeutigkeit zu beweisen.
export function countSolutions(m, compiled, limit = 2) {
  const domains = initialDomains(m, compiled);
  if (!domains.every(d => d.length) || !propagate(m, compiled, domains)) return { count: 0, first: null };
  const { n } = m;
  const { count } = compiled;
  const order = [...Array(count).keys()].sort((p, q) => domains[p].length - domains[q].length);
  const related = Array.from({ length: count }, () => []);
  for (const k of compiled.binary) {
    related[k.a].push(k);
    related[k.b].push(k);
  }
  const at = new Array(count).fill(-1);
  const rows = new Array(n).fill(false);
  const cols = new Array(n).fill(false);
  let found = 0;
  let first = null;
  const fits = (p, x) => related[p].every(({ a, b, test }) => {
    const other = a === p ? b : a;
    if (at[other] < 0) return true;
    return a === p ? test(x, at[other]) : test(at[other], x);
  });
  const search = k => {
    if (k === count) {
      found++;
      first ??= at.slice();
      return found >= limit;
    }
    const p = order[k];
    for (const x of domains[p]) {
      const r = Math.floor(x / n), c = x % n;
      if (rows[r] || cols[c] || !fits(p, x)) continue;
      at[p] = x;
      rows[r] = cols[c] = true;
      const stop = search(k + 1);
      at[p] = -1;
      rows[r] = cols[c] = false;
      if (stop) return true;
    }
    return false;
  };
  search(0);
  return { count: found, first };
}

export const victimIndex = puzzle => puzzle.people.findIndex(p => p.victim);

export function murdererOf(m, puzzle, cells) {
  const v = victimIndex(puzzle);
  const others = cells
    .map((_, i) => i)
    .filter(i => i !== v && m.room[cells[i]] === m.room[cells[v]]);
  return others.length === 1 ? others[0] : -1;
}

export function isCorrect(puzzle, placements, accused) {
  return accused === puzzle.murderer && placements.every((x, i) => x === puzzle.solution[i]);
}

// fmt.person(name, index) und fmt.room(phrase, roomId) erlauben Hervorhebungen im UI.
export function clueText(puzzle, clue, fmt = {}) {
  const person = fmt.person ?? (name => name);
  const room = fmt.room ?? (at => at);
  const P = person(puzzle.people[clue.p].name, clue.p);
  const Q = clue.q !== undefined ? person(puzzle.people[clue.q].name, clue.q) : '';
  const R = clue.room ? room(puzzle.rooms[clue.room].at, clue.room) : '';
  const o = clue.obj && OBJECT_TYPES[clue.obj];
  switch (clue.t) {
    case 'room': return `${P} war ${R}.`;
    case 'notRoom': return `${P} war nicht ${R}.`;
    case 'on': return clue.obj === 'c' ? `${P} saß auf einem Stuhl.` : `${P} stand auf einem Teppich.`;
    case 'floor': return `${P} stand auf blankem Boden – nicht auf einem Teppich und nicht auf einem Stuhl.`;
    case 'beside': return `${P} befand sich direkt neben ${o.dat}.`;
    case 'notBeside': return `${P} befand sich nicht neben ${o.dat}.`;
    case 'roomHas': return `${P} war in einem Raum mit ${o.dat}.`;
    case 'roomLacks': return `In dem Raum, in dem ${P} war, gab es ${o.neg}.`;
    case 'edge': return `${P} befand sich an einer Außenwand.`;
    case 'notEdge': return `${P} befand sich nicht an einer Außenwand.`;
    case 'row': return `${P} befand sich in Reihe ${clue.row + 1}.`;
    case 'col': return `${P} befand sich in Spalte ${COLUMN_LABELS[clue.col]}.`;
    case 'alone': return `${P} war allein in einem Raum.`;
    case 'sameRoom': return `${P} war im selben Raum wie ${Q}.`;
    case 'notSameRoom': return `${P} und ${Q} waren in verschiedenen Räumen.`;
    case 'above': return `${P} befand sich auf dem Plan weiter oben als ${Q}.`;
    case 'left': return `${P} befand sich auf dem Plan weiter links als ${Q}.`;
    default: throw new Error(`Unbekannter Hinweis: ${clue.t}`);
  }
}
