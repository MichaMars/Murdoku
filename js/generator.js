// Mordsrätsel – Fallgenerator.
// Erzeugt Fälle, die eindeutig sind und sich ohne Raten lösen lassen:
// Ein Fall wird nur angenommen, wenn der Logik-Löser (engine.logicSolve) ihn
// vollständig knackt und die vollständige Suche genau eine Lösung findet.
import { OBJECT_TYPES, buildModel, compileClues, countSolutions, isBinary, logicSolve, murdererOf, orthogonal } from './engine.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const range = n => [...Array(n).keys()];

function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function weighted(rng, items, weightOf) {
  let total = 0;
  for (const it of items) total += weightOf(it);
  let x = rng() * total;
  for (const it of items) {
    x -= weightOf(it);
    if (x < 0) return it;
  }
  return items[items.length - 1];
}

const weightedKey = (rng, table) => weighted(rng, Object.keys(table), k => table[k]);

// Gewichte je Hinweistyp. Schwere Fälle verraten seltener direkt Raum oder Reihe.
export const PROFILES = {
  einsteiger: { room: 4, notRoom: 1, on: 3, floor: 1, beside: 3, notBeside: 0.2, roomHas: 1.2, roomLacks: 0.3, edge: 1, notEdge: 0.5, row: 1.5, col: 1.5, alone: 1.5, sameRoom: 2, notSameRoom: 0.5, above: 0.4, left: 0.4 },
  leicht: { room: 3.5, notRoom: 1.2, on: 3, floor: 1, beside: 3, notBeside: 0.4, roomHas: 1.4, roomLacks: 0.5, edge: 1, notEdge: 0.6, row: 1, col: 1, alone: 1.5, sameRoom: 2, notSameRoom: 0.7, above: 0.7, left: 0.7 },
  mittel: { room: 2.5, notRoom: 1.5, on: 2.5, floor: 1, beside: 3, notBeside: 0.7, roomHas: 1.5, roomLacks: 0.8, edge: 1, notEdge: 0.8, row: 0.5, col: 0.5, alone: 1.5, sameRoom: 2, notSameRoom: 1, above: 1, left: 1 },
  schwer: { room: 1.5, notRoom: 1.5, on: 2, floor: 1, beside: 3, notBeside: 1, roomHas: 1.5, roomLacks: 1, edge: 1, notEdge: 1, row: 0.25, col: 0.25, alone: 1.5, sameRoom: 2, notSameRoom: 1.2, above: 1.3, left: 1.3 },
};

const ROOM_COUNTS = { 5: [4, 5], 6: [5, 6], 7: [6, 7], 8: [7, 8] };

const CLUE_ORDER = ['room', 'notRoom', 'on', 'floor', 'beside', 'notBeside', 'roomHas', 'roomLacks', 'edge', 'notEdge', 'row', 'col', 'alone', 'sameRoom', 'notSameRoom', 'above', 'left'];

export const THEMES = [
  {
    place: 'Villa Rosenhain',
    titles: ['Gewitter über Rosenhain', 'Das Testament', 'Stromausfall', 'Der Gärtner schweigt', 'Tee um fünf', 'Die verschlossene Tür', 'Erbschleicher', 'Der Abendempfang', 'Kaminfeuer', 'Das Familienporträt'],
    corridor: ['Flur', 'im Flur'],
    rooms: [['Küche', 'in der Küche'], ['Salon', 'im Salon'], ['Bibliothek', 'in der Bibliothek'], ['Arbeitszimmer', 'im Arbeitszimmer'], ['Esszimmer', 'im Esszimmer'], ['Wintergarten', 'im Wintergarten'], ['Bad', 'im Bad'], ['Schlafzimmer', 'im Schlafzimmer'], ['Musikzimmer', 'im Musikzimmer'], ['Billardzimmer', 'im Billardzimmer']],
    intros: [
      (v, k) => `Ein Gewitter tobt über der Villa Rosenhain, als im ganzen Haus das Licht ausgeht. Als es wieder hell wird, liegt ${v} leblos am Boden. ${k} Gäste waren im Haus – und genau eine Person war mit dem Opfer allein in einem Raum.`,
      (v, k) => `Kurz bevor das Testament verlesen wird, wird ${v} in der Villa Rosenhain tot aufgefunden. ${k} Gäste waren im Haus – eine Person war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Grandhotel Seeblick',
    titles: ['Zimmerservice', 'Die letzte Runde', 'Check-out für immer', 'Bitte nicht stören', 'Der Nachtportier', 'Zimmer 13', 'Das Kongressdinner', 'Frühstück für zwei', 'Die Hochzeitssuite', 'Der verlorene Schlüssel'],
    corridor: ['Korridor', 'im Korridor'],
    rooms: [['Lobby', 'in der Lobby'], ['Bar', 'an der Bar'], ['Restaurant', 'im Restaurant'], ['Suite', 'in der Suite'], ['Hotelküche', 'in der Hotelküche'], ['Wäscherei', 'in der Wäscherei'], ['Ballsaal', 'im Ballsaal'], ['Spa', 'im Spa'], ['Büro', 'im Büro'], ['Rezeption', 'an der Rezeption']],
    intros: [
      (v, k) => `Kurz vor Mitternacht im Grandhotel Seeblick: Der Nachtportier findet ${v} tot auf. ${k} Personen hielten sich zur Tatzeit im Erdgeschoss auf. Eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Seit Stunden hängt im Grandhotel Seeblick das Schild „Bitte nicht stören“. Als das Zimmermädchen nachsieht, ist ${v} tot. ${k} Personen waren im Haus – eine von ihnen war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Burg Rabenfels',
    titles: ['Die Nacht der Ahnen', 'Der Turm', 'Das Familienwappen', 'Das Burgfest', 'Der Geheimgang', 'Die Rüstung', 'Mitternachtsglocke', 'Das Turnier', 'Der Burgherr', 'Die letzte Fackel'],
    corridor: ['Wehrgang', 'im Wehrgang'],
    rooms: [['Rittersaal', 'im Rittersaal'], ['Kapelle', 'in der Kapelle'], ['Turmzimmer', 'im Turmzimmer'], ['Waffenkammer', 'in der Waffenkammer'], ['Weinkeller', 'im Weinkeller'], ['Bankettsaal', 'im Bankettsaal'], ['Bibliothek', 'in der Bibliothek'], ['Burgküche', 'in der Burgküche'], ['Wachstube', 'in der Wachstube'], ['Kemenate', 'in der Kemenate']],
    intros: [
      (v, k) => `Burg Rabenfels, kurz nach dem Glockenschlag um zwölf. ${v} wird tot aufgefunden, die Zugbrücke ist hochgezogen. ${k} Personen sind in der Burg – eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Das Burgfest auf Rabenfels ist in vollem Gang, als ${v} leblos gefunden wird. ${k} Gäste sind noch in der Burg – genau eine Person war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Stadtmuseum',
    titles: ['Nach Feierabend', 'Die Fälschung', 'Der leere Rahmen', 'Die Mumie', 'Vernissage', 'Das Fundstück', 'Der Kurator', 'Leihgabe', 'Alarmstufe Rot', 'Die Restaurierung'],
    corridor: ['Gang', 'im Gang'],
    rooms: [['Eingangshalle', 'in der Eingangshalle'], ['Galerie', 'in der Galerie'], ['Antikensaal', 'im Antikensaal'], ['Archiv', 'im Archiv'], ['Werkstatt', 'in der Werkstatt'], ['Café', 'im Café'], ['Museumsshop', 'im Museumsshop'], ['Depot', 'im Depot'], ['Direktion', 'in der Direktion'], ['Skulpturenhof', 'im Skulpturenhof']],
    intros: [
      (v, k) => `Die Alarmanlage des Stadtmuseums hat geschwiegen – und doch ist ${v} tot. ${k} Personen waren nach Feierabend noch im Haus. Eine davon war mit dem Opfer allein.`,
      (v, k) => `Am Morgen nach der Vernissage findet die Putzkolonne ${v} tot im Stadtmuseum. ${k} Personen waren über Nacht im Gebäude. Eine davon war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Theater Lindenhof',
    titles: ['Premiere', 'Der letzte Vorhang', 'Lampenfieber', 'Die zweite Besetzung', 'Applaus', 'Hinter den Kulissen', 'Der Souffleur', 'Generalprobe', 'Maskenball', 'Die Dernière'],
    corridor: ['Gang', 'im Gang'],
    rooms: [['Bühne', 'auf der Bühne'], ['Garderobe', 'in der Garderobe'], ['Foyer', 'im Foyer'], ['Requisite', 'in der Requisite'], ['Kantine', 'in der Kantine'], ['Probenraum', 'im Probenraum'], ['Loge', 'in der Loge'], ['Schneiderei', 'in der Schneiderei'], ['Maske', 'in der Maske'], ['Kasse', 'an der Kasse']],
    intros: [
      (v, k) => `Premierenabend im Theater Lindenhof. In der Pause fehlt ${v} – und wird kurz darauf tot gefunden. ${k} Personen waren hinter den Kulissen. Wer war mit dem Opfer allein?`,
      (v, k) => `Generalprobe im Theater Lindenhof: Beim Schlussapplaus fehlt ${v} und wird tot hinter der Bühne gefunden. ${k} Personen waren im Haus. Wer war mit dem Opfer allein?`,
    ],
  },
  {
    place: 'Jacht Seestern',
    titles: ['Windstille', 'Ankerplatz', 'Die Nachtwache', 'Kurs Süd', 'Sturmwarnung', 'Leinen los', 'Das Kapitänsdinner', 'Treibgut', 'Hafenrundfahrt', 'Ebbe'],
    corridor: ['Niedergang', 'im Niedergang'],
    rooms: [['Brücke', 'auf der Brücke'], ['Kombüse', 'in der Kombüse'], ['Salon', 'im Salon'], ['Kajüte', 'in der Kajüte'], ['Sonnendeck', 'auf dem Sonnendeck'], ['Maschinenraum', 'im Maschinenraum'], ['Bordbar', 'an der Bordbar'], ['Lagerraum', 'im Lagerraum'], ['Achterdeck', 'auf dem Achterdeck'], ['Funkraum', 'im Funkraum']],
    intros: [
      (v, k) => `Die Jacht Seestern ankert in einer stillen Bucht, als ${v} tot aufgefunden wird. ${k} Personen sind an Bord, niemand konnte das Schiff verlassen. Eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Ein Sturm treibt die Jacht Seestern zurück in den Hafen. An Bord liegt ${v} tot. ${k} Personen waren auf dem Schiff – eine von ihnen war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Sanatorium Waldesruh',
    titles: ['Die Kur', 'Frische Luft', 'Mittagsruhe', 'Das Rezept', 'Abendvisite', 'Bittere Medizin', 'Im Moorbad', 'Die Waage', 'Liegekur', 'Letzte Behandlung'],
    corridor: ['Wandelgang', 'im Wandelgang'],
    rooms: [['Speisesaal', 'im Speisesaal'], ['Lesesaal', 'im Lesesaal'], ['Badehaus', 'im Badehaus'], ['Arztzimmer', 'im Arztzimmer'], ['Terrasse', 'auf der Terrasse'], ['Musiksalon', 'im Musiksalon'], ['Liegehalle', 'in der Liegehalle'], ['Sauna', 'in der Sauna'], ['Gymnastiksaal', 'im Gymnastiksaal'], ['Teeküche', 'in der Teeküche']],
    intros: [
      (v, k) => `Im Sanatorium Waldesruh herrscht Mittagsruhe, als ${v} tot aufgefunden wird. ${k} Personen waren im Haus. Eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Die Abendvisite im Sanatorium Waldesruh endet mit einem Schrei: ${v} ist tot. ${k} Personen hielten sich im Kurhaus auf – eine war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Nachtexpress Aurora',
    titles: ['Abfahrt 23:10', 'Der Tunnel', 'Endstation', 'Blinder Passagier', 'Speisewagen', 'Nächster Halt', 'Der Schaffner', 'Schlafwagen 7', 'Grenzkontrolle', 'Verspätung'],
    corridor: ['Gang', 'im Gang'],
    rooms: [['Speisewagen', 'im Speisewagen'], ['Schlafwagen', 'im Schlafwagen'], ['Barwagen', 'im Barwagen'], ['Gepäckwagen', 'im Gepäckwagen'], ['Salonwagen', 'im Salonwagen'], ['Postwagen', 'im Postwagen'], ['Abteil', 'im Abteil'], ['Führerstand', 'im Führerstand'], ['Küchenwagen', 'im Küchenwagen'], ['Aussichtswagen', 'im Aussichtswagen']],
    intros: [
      (v, k) => `Der Nachtexpress Aurora rast durch die Dunkelheit, als der Schaffner ${v} tot entdeckt. ${k} Personen sind im Zug, und bis zum nächsten Halt steigt niemand aus. Eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Mitten im Tunnel geht im Nachtexpress Aurora das Licht aus. Als es wieder angeht, ist ${v} tot. ${k} Fahrgäste sind an Bord – eine Person war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Weingut Sonnenhang',
    titles: ['Die Weinlese', 'Jahrgang 1959', 'Im Fass', 'Rotwein', 'Die Verkostung', 'Spätlese', 'Der Kellermeister', 'Federweißer', 'Die letzte Flasche', 'Korkgeschmack'],
    corridor: ['Gewölbegang', 'im Gewölbegang'],
    rooms: [['Kelterhaus', 'im Kelterhaus'], ['Weinkeller', 'im Weinkeller'], ['Probierstube', 'in der Probierstube'], ['Fasslager', 'im Fasslager'], ['Hofladen', 'im Hofladen'], ['Kontor', 'im Kontor'], ['Gutsküche', 'in der Gutsküche'], ['Gästezimmer', 'im Gästezimmer'], ['Abfüllhalle', 'in der Abfüllhalle'], ['Innenhof', 'im Innenhof']],
    intros: [
      (v, k) => `Weinlese auf dem Weingut Sonnenhang. Beim Fest am Abend fehlt ${v} – und wird tot gefunden. ${k} Personen waren auf dem Gut. Eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Mitten in der großen Verkostung auf dem Weingut Sonnenhang wird ${v} tot aufgefunden. ${k} Personen waren auf dem Gut – eine war mit dem Opfer allein.`,
    ],
  },
  {
    place: 'Berghütte Edelweiß',
    titles: ['Lawinengefahr', 'Eingeschneit', 'Gipfelkreuz', 'Hüttenzauber', 'Der Bergführer', 'Neuschnee', 'Funkstille', 'Die Seilschaft', 'Schneesturm', 'Die letzte Gondel'],
    corridor: ['Flur', 'im Flur'],
    rooms: [['Gaststube', 'in der Gaststube'], ['Matratzenlager', 'im Matratzenlager'], ['Trockenraum', 'im Trockenraum'], ['Hüttenküche', 'in der Hüttenküche'], ['Schlafsaal', 'im Schlafsaal'], ['Skiraum', 'im Skiraum'], ['Sonnenterrasse', 'auf der Sonnenterrasse'], ['Vorratskammer', 'in der Vorratskammer'], ['Kaminzimmer', 'im Kaminzimmer'], ['Funkraum', 'im Funkraum']],
    intros: [
      (v, k) => `Ein Schneesturm hat die Berghütte Edelweiß von der Welt abgeschnitten. Am Morgen ist ${v} tot. ${k} Personen sitzen in der Hütte fest – eine von ihnen war mit dem Opfer allein.`,
      (v, k) => `Nach dem Hüttenabend auf der Berghütte Edelweiß wird ${v} tot aufgefunden. ${k} Personen waren in der Hütte. Eine davon war mit dem Opfer allein.`,
    ],
  },
];

// Das Opfer beginnt immer mit O, die Verdächtigen der Reihe nach mit A, B, C … –
// so findet man jeden Buchstaben auf dem Plan sofort wieder.
// Die ersten 18 Namen gehören zu den ursprünglichen Fällen, weitere entstehen aus Vor- und Nachnamen.
export const VICTIMS = ['Otto Reiter', 'Olga Brandt', 'Oskar Lang', 'Ottilie Wendt', 'Oliver Falk', 'Odette Kranz', 'Olaf Stern', 'Ortrud Holm', 'Oswald Marquardt', 'Olivia Albers', 'Ole Seidel', 'Ophelia Roth', 'Orlando Moll', 'Oda Hahn', 'Ottokar Engel', 'Oriana Kühn', 'Odilo Becker', 'Olympia Ostertag'];
const VICTIM_FIRST = ['Otto', 'Olga', 'Oskar', 'Ottilie', 'Oliver', 'Odette', 'Olaf', 'Ortrud', 'Oswald', 'Olivia', 'Ole', 'Ophelia', 'Orlando', 'Oda', 'Ottokar', 'Oriana', 'Odilo', 'Olympia', 'Oona', 'Omar', 'Orla', 'Ortwin', 'Oxana', 'Onno', 'Ottmar', 'Odile'];
const SURNAMES = ['Reiter', 'Brandt', 'Lang', 'Wendt', 'Falk', 'Kranz', 'Stern', 'Holm', 'Marquardt', 'Albers', 'Seidel', 'Roth', 'Moll', 'Hahn', 'Engel', 'Kühn', 'Becker', 'Ostertag', 'Winter', 'Sommer', 'Graf', 'Vogt', 'Lindner', 'Peters', 'Hoffmann', 'Busch', 'Kessler', 'Wolf', 'Brenner', 'Hartmann', 'Seeger', 'Brückner', 'Thiel', 'Kaiser', 'Lorenz', 'Krämer', 'Pohl', 'Franke', 'Jäger', 'Ritter', 'Adler'];
export const victimName = k => `${VICTIM_FIRST[k % VICTIM_FIRST.length]} ${SURNAMES[(k * 7 + 3) % SURNAMES.length]}`;

const SUSPECTS = {
  A: ['Anton', 'Anna', 'Arne', 'Alma'],
  B: ['Bea', 'Bruno', 'Berta', 'Ben'],
  C: ['Clara', 'Carl', 'Charlotte', 'Cem'],
  D: ['David', 'Doris', 'Dieter', 'Dana'],
  E: ['Emil', 'Elif', 'Erik', 'Emma'],
  F: ['Frieda', 'Felix', 'Fatma', 'Finn'],
  G: ['Gustav', 'Greta', 'Georg', 'Gina'],
};

// Bestimmt nur Frisur und Bart im Porträt (js/art.js) – Hinweistexte kommen ohne Pronomen aus.
const FEMININE = new Set(['Anna', 'Alma', 'Bea', 'Berta', 'Clara', 'Charlotte', 'Doris', 'Dana', 'Elif', 'Emma', 'Frieda', 'Fatma', 'Greta', 'Gina', 'Olga', 'Ottilie', 'Odette', 'Ortrud', 'Olivia', 'Ophelia', 'Oda', 'Oriana', 'Olympia', 'Oona', 'Orla', 'Oxana', 'Odile']);
const lookOf = name => (FEMININE.has(name.split(' ')[0]) ? 'f' : 'm');

const COUNT_WORDS = { 4: 'Vier', 5: 'Fünf', 6: 'Sechs', 7: 'Sieben' };

// Grundriss: Rechtecke rekursiv teilen, dann kleine Nachbarn verschmelzen (L-Räume).
function makeLayout(rng, n, roomCount) {
  const rects = [{ r: 0, c: 0, h: n, w: n }];
  const target = roomCount + randInt(rng, 1, 2);
  while (rects.length < target) {
    const open = rects.filter(x => x.w >= 2 || x.h >= 2);
    if (!open.length) break;
    const x = weighted(rng, open, x => (x.w * x.h) ** 1.5);
    let vertical = x.w > x.h ? true : x.h > x.w ? false : rng() < 0.5;
    if (vertical && x.w < 2) vertical = false;
    if (!vertical && x.h < 2) vertical = true;
    const len = vertical ? x.w : x.h;
    const cut = len >= 4 ? randInt(rng, 2, len - 2) : randInt(rng, 1, len - 1);
    const parts = vertical
      ? [{ r: x.r, c: x.c, h: x.h, w: cut }, { r: x.r, c: x.c + cut, h: x.h, w: x.w - cut }]
      : [{ r: x.r, c: x.c, h: cut, w: x.w }, { r: x.r + cut, c: x.c, h: x.h - cut, w: x.w }];
    rects.splice(rects.indexOf(x), 1, ...parts);
  }
  const grid = new Array(n * n);
  rects.forEach((x, k) => {
    for (let r = 0; r < x.h; r++) for (let c = 0; c < x.w; c++) grid[(x.r + r) * n + x.c + c] = k;
  });
  const sizes = () => {
    const s = new Map();
    for (const k of grid) s.set(k, (s.get(k) || 0) + 1);
    return s;
  };
  let s = sizes();
  while (s.size > roomCount) {
    const min = Math.min(...s.values());
    const small = shuffle(rng, [...s.keys()].filter(k => s.get(k) === min))[0];
    const touching = new Set();
    grid.forEach((k, i) => {
      if (k === small) for (const j of orthogonal(n, i)) if (grid[j] !== small) touching.add(grid[j]);
    });
    const into = shuffle(rng, [...touching]).sort((a, b) => s.get(a) - s.get(b))[0];
    grid.forEach((k, i) => { if (k === small) grid[i] = into; });
    s = sizes();
  }
  const values = [...s.values()];
  if (Math.min(...values) < 2 || Math.max(...values) > Math.ceil(n * n * 0.28)) return null;
  const ids = new Map();
  return grid.map(k => {
    if (!ids.has(k)) ids.set(k, String.fromCharCode(65 + ids.size));
    return ids.get(k);
  });
}

// Lösung: eine Person pro Reihe und Spalte; genau eine weitere Person teilt den Raum des Opfers.
function placePeople(rng, n, layout) {
  const victim = n - 1;
  for (let tries = 0; tries < 200; tries++) {
    const cols = shuffle(rng, range(n));
    const rows = shuffle(rng, range(n));
    const cells = rows.map(r => r * n + cols[r]);
    const sharing = cells.filter((x, p) => p !== victim && layout[x] === layout[cells[victim]]);
    if (sharing.length === 1) return cells;
  }
  return null;
}

function furnish(rng, n, layout, personCells) {
  const taken = new Set(personCells);
  return layout.map((roomId, i) => {
    if (taken.has(i)) return weightedKey(rng, { '.': 46, c: 30, r: 24 });
    const around = orthogonal(n, i);
    const atWall = around.length < 4 || around.some(j => layout[j] !== roomId);
    return weightedKey(rng, atWall
      ? { '.': 38, c: 13, r: 9, t: 9, p: 14, s: 16 }
      : { '.': 38, c: 16, r: 14, t: 20, p: 8, s: 4 });
  });
}

// Alle Aussagen, die in der Lösung wahr sind.
function candidates(m, cells, victim) {
  const { n } = m;
  const out = [];
  const add = (clue, key) => out.push({ ...clue, key });
  const murderer = cells.findIndex((y, q) => q !== victim && m.room[y] === m.room[cells[victim]]);
  for (let p = 0; p < cells.length; p++) {
    const x = cells[p];
    const room = m.room[x];
    const r = Math.floor(x / n), c = x % n;
    // Raum des Mörders direkt zu nennen, verrät die Tat, bevor der Plan gelöst ist.
    if (p !== murderer) add({ p, t: 'room', room }, `room${p}`);
    for (const id of m.roomIds) if (id !== room) add({ p, t: 'notRoom', room: id }, `notRoom${p}${id}`);
    if (m.obj[x]) add({ p, t: 'on', obj: m.obj[x] }, `on${p}`);
    else add({ p, t: 'floor' }, `floor${p}`);
    const near = new Set(m.nbrs[x].map(j => m.obj[j]).filter(Boolean));
    for (const o of Object.keys(OBJECT_TYPES)) {
      const inRoom = m.roomObjects[room].has(o);
      if (near.has(o)) add({ p, t: 'beside', obj: o }, `beside${p}${o}`);
      else if (inRoom) add({ p, t: 'notBeside', obj: o }, `notBeside${p}${o}`);
      add({ p, t: inRoom ? 'roomHas' : 'roomLacks', obj: o }, `roomObj${p}${o}`);
    }
    const edge = r === 0 || c === 0 || r === n - 1 || c === n - 1;
    add({ p, t: edge ? 'edge' : 'notEdge' }, `edge${p}`);
    add({ p, t: 'row', row: r }, `row${p}`);
    add({ p, t: 'col', col: c }, `col${p}`);
    if (!cells.some((y, q) => q !== p && m.room[y] === room)) add({ p, t: 'alone' }, `alone${p}`);
    for (let q = 0; q < cells.length; q++) {
      if (q === p) continue;
      const y = cells[q];
      const pair = `${Math.min(p, q)}-${Math.max(p, q)}`;
      if (m.room[y] === room) {
        // Würde den Mörder direkt verraten.
        if (p !== victim && q !== victim) add({ p, t: 'sameRoom', q }, `same${pair}`);
      } else {
        add({ p, t: 'notSameRoom', q }, `diff${pair}`);
      }
      if (Math.floor(y / n) > r) add({ p, t: 'above', q }, `above${p}-${q}`);
      if (y % n > c) add({ p, t: 'left', q }, `left${p}-${q}`);
    }
  }
  return out;
}

const openness = domains => domains.reduce((sum, d) => sum + d.length - 1, 0);

function selectClues(rng, m, cells, profile) {
  const count = cells.length;
  const victim = count - 1;
  const all = candidates(m, cells, victim);
  const typeCount = {};
  for (const c of all) typeCount[`${c.p}${c.t}`] = (typeCount[`${c.p}${c.t}`] || 0) + 1;
  const baseWeight = c => profile[c.t] / typeCount[`${c.p}${c.t}`];
  const used = new Set();
  let chosen = [];
  const take = c => { chosen.push(c); used.add(c.key); };
  const solve = list => logicSolve(m, compileClues(m, list, count));

  // Jede Person bekommt mindestens eine Aussage.
  for (let p = 0; p < count; p++) take(weighted(rng, all.filter(c => c.p === p), baseWeight));

  const maxClues = Math.round(count * 2.5);
  for (;;) {
    const res = solve(chosen);
    if (!res.ok) return null;
    if (res.solved) break;
    if (chosen.length >= maxClues) return null;
    const before = openness(res.domains);
    const open = all.filter(c => !used.has(c.key));
    const need = c => Math.max(res.domains[c.p].length, isBinary(c) ? res.domains[c.q].length : 1) > 1 ? 1 : 0.1;
    const pool = open.slice();
    const sample = [];
    while (sample.length < 24 && pool.length) {
      const c = weighted(rng, pool, c => baseWeight(c) * need(c));
      sample.push(c);
      pool.splice(pool.indexOf(c), 1);
    }
    let best = sample[0], bestScore = -1;
    for (const c of sample) {
      const gain = before - openness(solve([...chosen, c]).domains);
      const score = gain * profile[c.t] * (0.75 + 0.5 * rng());
      if (score > bestScore) { best = c; bestScore = score; }
    }
    take(best);
  }

  // Überflüssige Aussagen wieder streichen – jede Person behält mindestens eine.
  const perPerson = new Array(count).fill(0);
  for (const c of chosen) perPerson[c.p]++;
  for (const c of shuffle(rng, chosen)) {
    if (perPerson[c.p] <= 1) continue;
    const trial = chosen.filter(x => x !== c);
    if (solve(trial).solved) {
      chosen = trial;
      perPerson[c.p]--;
    }
  }
  return chosen;
}

function castPeople(rng, count, victim) {
  const suspects = Object.values(SUSPECTS).slice(0, count - 1).map(names => names[Math.floor(rng() * names.length)]);
  return [...suspects.map(name => ({ name, look: lookOf(name) })), { name: victim, look: lookOf(victim), victim: true }];
}

function nameRooms(rng, theme, m) {
  const pool = shuffle(rng, theme.rooms);
  const rooms = {};
  let corridorUsed = false;
  for (const id of m.roomIds) {
    const rs = m.roomCells[id].map(i => Math.floor(i / m.n));
    const cs = m.roomCells[id].map(i => i % m.n);
    const h = Math.max(...rs) - Math.min(...rs) + 1;
    const w = Math.max(...cs) - Math.min(...cs) + 1;
    const corridor = !corridorUsed && Math.min(h, w) === 1 && Math.max(h, w) >= 3;
    corridorUsed ||= corridor;
    const [name, at] = corridor ? theme.corridor : pool.pop();
    rooms[id] = { name, at };
  }
  return rooms;
}

const toRows = (flat, n) => range(n).map(r => flat.slice(r * n, r * n + n).join(''));

export function generateCase({ seed, size, profile, difficulty, theme, title, variant = 0, id, number, victim }) {
  const rng = mulberry32(seed);
  const [minRooms, maxRooms] = ROOM_COUNTS[size];
  for (let attempt = 1; attempt <= 400; attempt++) {
    const layout = makeLayout(rng, size, randInt(rng, minRooms, maxRooms));
    if (!layout) continue;
    const cells = placePeople(rng, size, layout);
    if (!cells) continue;
    const base = { size, layout: toRows(layout, size), objects: toRows(furnish(rng, size, layout, cells), size) };
    const m = buildModel(base);
    const picked = selectClues(rng, m, cells, PROFILES[profile]);
    if (!picked) continue;
    if (countSolutions(m, compileClues(m, picked, size)).count !== 1) continue;
    const clues = picked
      .map(({ key, ...clue }) => clue)
      .sort((a, b) => a.p - b.p || CLUE_ORDER.indexOf(a.t) - CLUE_ORDER.indexOf(b.t));
    const people = castPeople(rng, size, victim);
    const puzzle = {
      id,
      number,
      title,
      place: theme.place,
      difficulty,
      size,
      intro: theme.intros[variant % theme.intros.length](victim, COUNT_WORDS[size - 1]),
      rooms: nameRooms(rng, theme, m),
      layout: base.layout,
      objects: base.objects,
      people,
      clues,
      solution: cells,
      murderer: -1,
      seed,
    };
    puzzle.murderer = murdererOf(m, puzzle, cells);
    return { puzzle, attempts: attempt };
  }
  return null;
}
