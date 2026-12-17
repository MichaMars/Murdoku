// Mordsrätsel – Oberfläche.
// Allein oder gegeneinander: Alle lösen nacheinander denselben Fall auf Zeit,
// die Rangliste merkt sich die Zeiten pro Fall auf diesem Gerät.
import { PUZZLES } from './puzzles.js';
import { COLUMN_LABELS, OBJECT_TYPES, buildModel, clueText, isCorrect, victimIndex } from './engine.js';
import { FURNITURE_SPRITE, avatar, furniture } from './art.js';
import { esc, formatDate, formatTime, plural } from './format.js';
import * as store from './storage.js';

const PENALTY_MS = 30_000;
const MAX_PLAYERS = 6;
const DIFFICULTIES = ['Einsteiger', 'Leicht', 'Mittel', 'Schwer'];
const PERSON_COLORS = ['#e0565b', '#2f9e8f', '#e3a33b', '#6a9f3a', '#4a74c9', '#8a5ad0', '#d0609c', '#2b8fb3'];
const VICTIM_COLOR = '#5b5f7a';
const ROOM_TINTS = ['#c9d6ea', '#c3b6df', '#d3e8f4', '#e8dfcb', '#cfe0c8', '#e7cfdc', '#c3cbe3', '#dcd5f0', '#c8e1df'];
const FLOORS = ['dielen', 'fliesen', 'teppich', 'stein', 'holz', 'karo'];
const BUBBLES = ['#d6d2f7', '#cdeef0', '#d8e5fb', '#fbe1cd', '#dcecd2', '#e9d8f3', '#d2e9f7'];
const VICTIM_BUBBLE = '#f7d3e1';

const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICONS = {
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  trash: svg('<path d="M3.5 6h17M8.5 6V4h7v2M18.5 6l-1 14h-11l-1-14"/>'),
};

const LOGO = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">
  <defs><clipPath id="lens"><circle cx="27" cy="27" r="17"/></clipPath></defs>
  <circle cx="27" cy="27" r="17" fill="#f6f1e6"/>
  <path clip-path="url(#lens)" d="M8 18h40M8 27h40M8 36h40M18 8v40M27 8v40M36 8v40" stroke="#1c1e36" stroke-opacity=".25" stroke-width="1.6"/>
  <circle cx="31.5" cy="22.5" r="3.6" fill="#e0565b"/>
  <circle cx="27" cy="27" r="17" fill="none" stroke="#f2b84e" stroke-width="4"/>
  <path d="M39.5 39.5 53 53" stroke="#f2b84e" stroke-width="7" stroke-linecap="round"/>
</svg>`;

const app = document.getElementById('app');
document.body.insertAdjacentHTML('afterbegin', FURNITURE_SPRITE);

const state = {
  screen: 'home',
  puzzle: null,
  model: null,
  setup: { mode: 'solo', names: [''] },
  session: null, // { mode, players: [{ name, result }], current }
  turn: null,
  lbCase: PUZZLES[0].id,
  lbReturn: 'home',
  level: DIFFICULTIES.includes(store.getPrefs().level) ? store.getPrefs().level : DIFFICULTIES[0],
};

// --- Kleine Helfer ---------------------------------------------------------

const personColor = (p, i) => (p.people[i].victim ? VICTIM_COLOR : PERSON_COLORS[i % PERSON_COLORS.length]);
const firstName = name => name.split(' ')[0];

function roomStyle(m, id) {
  const k = m.roomIds.indexOf(id);
  return { tint: ROOM_TINTS[k % ROOM_TINTS.length], floor: FLOORS[k % FLOORS.length] };
}

// Rundes Gesicht für Spielfeld, Leiste und Anklage.
function face(p, i, extra = '') {
  const person = p.people[i];
  return `<span class="face${person.victim ? ' victim' : ''}${extra}" style="--pc:${personColor(p, i)}">${avatar(person, personColor(p, i), { crop: true })}</span>`;
}

// Polaroid mit ganzem Porträt für Akte und Hinweiskarten; mit `action` als antippbarer Knopf.
function polaroid(p, i, extra = '', action = '') {
  const person = p.people[i];
  const [tag, attrs] = action ? ['button', ` type="button" data-action="${action}" data-person="${i}" aria-label="${esc(person.name)} auswählen"`] : ['figure', ''];
  return `<${tag} class="polaroid${person.victim ? ' victim' : ''}${extra}"${attrs}>
    <span class="pic">${avatar(person, personColor(p, i))}</span>
    <span class="cap">${esc(firstName(person.name))}</span>
  </${tag}>`;
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const elapsed = t => Date.now() - t.start + t.penaltyMs;

let toastTimer = 0;
function toast(message, kind = '') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = message;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function ask({ title, text = '', ok = 'OK', cancel = 'Abbrechen', danger = false }) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'overlay';
    el.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="ask-title">
      <h2 id="ask-title">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
      <div class="modal-actions">
        <button class="btn ghost" data-answer="no">${esc(cancel)}</button>
        <button class="btn ${danger ? 'danger-solid' : 'primary'}" data-answer="yes">${esc(ok)}</button>
      </div></div>`;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-answer]');
      if (!b && e.target !== el) return;
      el.remove();
      resolve(b?.dataset.answer === 'yes');
    });
    document.body.append(el);
    el.querySelector('[data-answer="yes"]').focus();
  });
}

// --- Bildschirme -----------------------------------------------------------

const VIEWS = {
  home: { html: homeHTML },
  setup: { html: setupHTML },
  handover: { html: handoverHTML },
  play: { html: playHTML, mount: mountPlay },
  turnDone: { html: turnDoneHTML },
  results: { html: resultsHTML },
  leaderboard: { html: leaderboardHTML },
};

let timerId = 0;
function stopTimer() {
  clearInterval(timerId);
  timerId = 0;
}

function render() {
  stopTimer();
  const view = VIEWS[state.screen];
  app.innerHTML = view.html();
  view.mount?.();
}

function go(screen) {
  state.screen = screen;
  render();
  window.scrollTo(0, 0);
}

function homeHTML() {
  const level = state.level;
  const list = PUZZLES.filter(p => p.difficulty === level);
  const best = new Map(list.map(p => [p.id, store.bestEntry(p.id)]));
  const solved = list.filter(p => best.get(p.id)).length;
  const next = list.find(p => !best.get(p.id));
  return `<main class="screen home">
    <header class="hero">
      ${LOGO}
      <h1 class="brand">Mordsrätsel</h1>
      <p class="tagline">Ein Mord, ein Grundriss – und nur eine Person war mit dem Opfer allein. Allein knobeln oder gegeneinander auf Zeit.</p>
      <div class="hero-actions">
        <button class="btn ghost" data-action="rules">Spielregeln</button>
        <button class="btn ghost" data-action="leaderboard">Rangliste</button>
      </div>
    </header>
    <nav class="segmented dark level-tabs" aria-label="Schwierigkeit">
      ${DIFFICULTIES.map(d => `<button data-action="level" data-level="${d}" aria-pressed="${d === level}">${d}</button>`).join('')}
    </nav>
    <div class="level-bar">
      <p class="level-info">${list.length} Fälle · ${list[0].size} × ${list[0].size} · <strong>${solved}</strong> gelöst</p>
      ${next ? `<button class="btn primary small" data-action="open-case" data-id="${next.id}">Weiter mit Fall ${next.number}</button>` : ''}
    </div>
    <section class="case-group" data-level="${level}">
      <div class="case-grid">${list.map(p => caseCard(p, best.get(p.id))).join('')}</div>
    </section>
  </main>`;
}

function caseCard(p, best) {
  return `<button class="case-card${best ? ' solved' : ''}" data-action="open-case" data-id="${p.id}">
    <span class="case-top">${face(p, victimIndex(p))}<span class="case-no">Fall ${p.number}</span>${best ? '<span class="case-check" aria-label="gelöst">✓</span>' : ''}</span>
    <span class="case-title">${esc(p.title)}</span>
    <span class="case-place">${esc(p.place)}</span>
    <span class="case-best">${best ? `${formatTime(best.totalMs)} · ${esc(best.name)}` : 'Noch ungelöst'}</span>
  </button>`;
}

function openCase(id, setup = null) {
  state.puzzle = PUZZLES.find(p => p.id === id);
  state.model = buildModel(state.puzzle);
  state.session = null;
  state.level = state.puzzle.difficulty;
  if (setup) {
    state.setup = { mode: setup.mode, names: setup.names.slice() };
  } else {
    const prefs = store.getPrefs();
    state.setup = { mode: 'solo', names: (prefs.names ?? ['']).slice() };
    setMode(prefs.mode === 'multi' ? 'multi' : 'solo');
  }
  go('setup');
}

function setMode(mode) {
  const s = state.setup;
  s.mode = mode;
  if (mode === 'solo') {
    s.names = [s.names[0] ?? ''];
  } else {
    const remembered = store.getPrefs().names ?? [];
    while (s.names.length < 2) s.names.push(remembered[s.names.length] ?? '');
  }
}

function setupHTML() {
  const p = state.puzzle;
  const s = state.setup;
  const multi = s.mode === 'multi';
  const top = store.getEntries(p.id).slice(0, 3);
  return `<main class="screen setup">
    <nav class="topnav"><button class="link" data-action="home">‹ Alle Fälle</button></nav>
    <article class="dossier">
      <span class="dossier-stamp">Akte</span>
      <p class="eyebrow">Fall ${p.number} · ${p.difficulty} · ${p.size} × ${p.size}</p>
      <h1>${esc(p.title)}</h1>
      <p class="place">${esc(p.place)}</p>
      <p class="intro">${esc(p.intro)}</p>
      <div class="cast">${p.people.map((_, i) => polaroid(p, i, ' small')).join('')}</div>
    </article>
    <section class="panel">
      <h2>Wer ermittelt?</h2>
      <div class="segmented">
        <button data-action="mode" data-mode="solo" aria-pressed="${!multi}">Allein</button>
        <button data-action="mode" data-mode="multi" aria-pressed="${multi}">Gegeneinander</button>
      </div>
      <p class="help">${multi
        ? 'Alle lösen nacheinander denselben Fall auf diesem Gerät. Die Uhr stoppt, sobald Plan und Anklage stimmen – die schnellste Zeit gewinnt.'
        : 'Löse den Fall so schnell du kannst. Deine Zeit landet in der Rangliste.'}</p>
      <div class="player-list">
        ${s.names.map((name, i) => `<div class="player-row">
          <span class="player-no">${i + 1}</span>
          <input class="player-input" data-index="${i}" value="${esc(name)}" placeholder="${multi ? `Name Spieler ${i + 1}` : 'Dein Name'}" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done">
          ${multi && s.names.length > 2 ? `<button class="icon-btn" data-action="remove-player" data-index="${i}" aria-label="Spieler ${i + 1} entfernen">✕</button>` : ''}
        </div>`).join('')}
      </div>
      ${multi ? `<div class="row-actions">
        <button class="btn ghost small" data-action="add-player" ${s.names.length >= MAX_PLAYERS ? 'disabled' : ''}>+ Spieler</button>
        <button class="btn ghost small" data-action="shuffle-players">Reihenfolge auslosen</button>
      </div>` : ''}
      <button class="btn primary big" data-action="start">Ermittlung starten</button>
    </section>
    ${top.length ? `<section class="panel"><h2>Bestzeiten</h2>${leaderboardList(top)}</section>` : ''}
  </main>`;
}

function startSession() {
  const s = state.setup;
  const typed = s.names.map((n, i) => n.trim() || (s.mode === 'multi' ? `Spieler ${i + 1}` : 'Detektiv'));
  const seen = {};
  const names = typed.map(n => {
    seen[n] = (seen[n] || 0) + 1;
    return seen[n] > 1 ? `${n} ${seen[n]}` : n;
  });
  const remembered = store.getPrefs().names ?? [];
  store.setPrefs({ mode: s.mode, names: s.mode === 'multi' ? names : [names[0], ...remembered.slice(1)] });
  state.session = { mode: s.mode, players: names.map(name => ({ name, result: null })), current: 0 };
  go('handover');
}

function handoverHTML() {
  const p = state.puzzle;
  const s = state.session;
  const player = s.players[s.current];
  const multi = s.mode === 'multi';
  const status = (x, i) => (x.result ? (x.result.solved ? '✓ fertig' : 'aufgegeben') : i === s.current ? 'ist dran' : 'wartet');
  return `<main class="screen center handover">
    <p class="eyebrow">Fall ${p.number} · ${esc(p.title)}</p>
    ${multi ? `<p class="turn-count">Ermittler ${s.current + 1} von ${s.players.length}</p>` : ''}
    <h1>${esc(player.name)}</h1>
    <p class="lead">${multi ? `Gib das Gerät an ${esc(player.name)}. Alle anderen schauen bitte weg!` : 'Sobald du bereit bist, läuft die Uhr.'}</p>
    ${multi ? `<ol class="order">${s.players.map((x, i) => `<li class="${i === s.current ? 'now' : ''}"><span>${esc(x.name)}</span><span>${status(x, i)}</span></li>`).join('')}</ol>` : ''}
    <button class="btn primary big" data-action="begin-turn">Bereit – Uhr starten</button>
    <button class="btn ghost" data-action="abort-session">${multi ? 'Runde abbrechen' : 'Zurück'}</button>
  </main>`;
}

function newTurn() {
  const count = state.puzzle.people.length;
  return {
    placements: new Array(count).fill(-1),
    marks: new Set(),
    notes: new Set(), // "zelle:person" – Vermutungen, beliebig oft pro Person
    struck: new Set(),
    selected: -1,
    tool: 'place',
    accused: -1,
    history: [],
    start: Date.now(),
    penaltyMs: 0,
    misses: 0,
  };
}

function playHTML() {
  const p = state.puzzle;
  const s = state.session;
  return `<main class="screen play">
    <header class="play-bar">
      <button class="btn ghost small" data-action="give-up">Aufgeben</button>
      <div class="play-title">
        <span class="who">${esc(s.players[s.current].name)}</span>
        <span class="case">Fall ${p.number} · ${esc(p.title)}</span>
      </div>
      <div class="timer" id="timer">0:00,0</div>
    </header>
    <div class="play-layout">
      <section class="board-col">
        <div class="board-frame" id="board-frame">
          <div class="legend-tip">
            <button class="legend-btn" data-action="legend" aria-expanded="false" aria-label="Legende: Was ist begehbar?">i</button>
            <div class="legend-pop" role="tooltip">
              ${legendHTML()}
              <p class="legend-note"><em>Neben</em> heißt: direkt angrenzend im selben Raum.</p>
            </div>
          </div>
          <div class="board" id="board" style="--n:${p.size}"></div>
        </div>
        <div class="toolbar">
          <div class="segmented dark" id="tools">
            <button data-action="tool" data-tool="place">Setzen</button>
            <button data-action="tool" data-tool="note">Notiz</button>
            <button data-action="tool" data-tool="mark" aria-label="Kreuz: Felder ausschließen">✕</button>
          </div>
          <button class="icon-btn" data-action="undo" aria-label="Rückgängig" title="Rückgängig">${ICONS.undo}</button>
          <button class="icon-btn" data-action="clear" aria-label="Plan leeren" title="Plan leeren">${ICONS.trash}</button>
          <button class="btn small accuse-btn" id="accuse-btn" data-action="accuse">Anklagen</button>
        </div>
        <div class="roster" id="roster"></div>
      </section>
      <section class="info-col">
        <div class="scards" id="clues"></div>
      </section>
    </div>
  </main>`;
}

function legendHTML() {
  const types = Object.keys(OBJECT_TYPES);
  const item = o => `<span class="lg-item">${furniture(o, 'lg-icon')}<span>${OBJECT_TYPES[o].name}</span></span>`;
  return `<div class="legend-strip">
    <div class="lg ok"><span class="lg-title">Begehbar</span>${types.filter(o => OBJECT_TYPES[o].occupiable).map(item).join('')}</div>
    <div class="lg no"><span class="lg-title">Tabu</span>${types.filter(o => !OBJECT_TYPES[o].occupiable).map(item).join('')}</div>
  </div>`;
}

function mountPlay() {
  updatePlay();
  renderClues();
  const el = document.getElementById('timer');
  const tick = () => { if (state.turn) el.textContent = formatTime(elapsed(state.turn)); };
  tick();
  timerId = setInterval(tick, 100);
}

// Raumschild sitzt auf der oberen Wand des Raums, über dem längsten Stück (max. 3 Felder).
function roomLabels(m) {
  const { n } = m;
  return m.roomIds.map(id => {
    let best = null;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m.room[r * n + c] !== id || (c > 0 && m.room[r * n + c - 1] === id)) continue;
        let len = 0;
        while (c + len < n && m.room[r * n + c + len] === id) len++;
        const score = Math.min(len, 3) * 10 - r * 100;
        if (!best || score > best.score) best = { id, r, c, len, score };
      }
    }
    return best;
  });
}

function boardHTML(p, m, { placements, marks = new Set(), notes = new Set(), selected = -1, crimeRoom = null, interactive = true }) {
  const { n } = m;
  const occupant = new Array(m.cells).fill(-1);
  const rowUse = new Array(n).fill(0);
  const colUse = new Array(n).fill(0);
  placements.forEach((x, i) => {
    if (x < 0) return;
    occupant[x] = i;
    rowUse[Math.floor(x / n)]++;
    colUse[x % n]++;
  });
  const noted = new Map();
  for (const key of notes) {
    const [cell, person] = key.split(':').map(Number);
    if (!noted.has(cell)) noted.set(cell, []);
    noted.get(cell).push(person);
  }
  const parts = ['<div class="b-corner"></div>'];
  for (let c = 0; c < n; c++) parts.push(`<div class="b-head" style="grid-area:1/${c + 2}">${COLUMN_LABELS[c]}</div>`);
  for (let r = 0; r < n; r++) parts.push(`<div class="b-head" style="grid-area:${r + 2}/1">${r + 1}</div>`);
  for (let i = 0; i < m.cells; i++) {
    const r = Math.floor(i / n), c = i % n;
    const id = m.room[i];
    const who = occupant[i];
    const o = m.obj[i];
    const { tint, floor } = roomStyle(m, id);
    const cls = ['cell', `floor-${floor}`];
    const wallTop = r === 0 || m.room[i - n] !== id;
    const wallLeft = c === 0 || m.room[i - 1] !== id;
    if (wallTop) cls.push('wt');
    if (r === n - 1 || m.room[i + n] !== id) cls.push('wb');
    if (wallLeft) cls.push('wl');
    if (c === n - 1 || m.room[i + 1] !== id) cls.push('wr');
    if (!m.occupiable[i]) cls.push('blocked');
    if (who < 0 && interactive && (rowUse[r] || colUse[c])) cls.push('line');
    if (id === crimeRoom) cls.push('crime');
    // Wände werfen Schatten nach rechts unten – gibt dem Plan Tiefe.
    const shadows = [];
    if (wallTop) shadows.push('inset 0 8px 7px -7px rgba(16,18,40,.5)');
    if (wallLeft) shadows.push('inset 8px 0 7px -7px rgba(16,18,40,.4)');
    let inner = o ? furniture(o) : '';
    if (who >= 0) {
      const clash = rowUse[r] > 1 || colUse[c] > 1;
      inner += face(p, who, `${who === selected ? ' selected' : ''}${clash ? ' clash' : ''}`);
    } else if (marks.has(i)) {
      inner += '<span class="mark" aria-hidden="true">✕</span>';
    } else if (noted.has(i)) {
      // Eine Notiz steht in der Mitte, mehrere rutschen in die Ecken (dann an die Kanten).
      const list = noted.get(i).sort((a, b) => a - b);
      inner += `<span class="notes${list.length === 1 ? ' single' : ''}" aria-hidden="true">${list.map((pi, k) => `<span class="note s${k}${pi === selected ? ' hl' : ''}" style="--pc:${personColor(p, pi)}">${esc(p.people[pi].name[0])}</span>`).join('')}</span>`;
    }
    const label = [
      `${COLUMN_LABELS[c]}${r + 1}`,
      p.rooms[id].name,
      o && OBJECT_TYPES[o].name,
      who >= 0 && p.people[who].name,
      who < 0 && marks.has(i) && 'ausgeschlossen',
      who < 0 && !marks.has(i) && noted.has(i) && `Notiz: ${noted.get(i).map(pi => firstName(p.people[pi].name)).join(', ')}`,
    ].filter(Boolean).join(', ');
    const style = `grid-area:${r + 2}/${c + 2};--tint:${tint}${shadows.length ? `;box-shadow:${shadows.join(',')}` : ''}`;
    parts.push(interactive
      ? `<button type="button" class="${cls.join(' ')}" data-action="cell" data-cell="${i}" style="${style}" aria-label="${esc(label)}">${inner}</button>`
      : `<div class="${cls.join(' ')}" style="${style}" aria-label="${esc(label)}">${inner}</div>`);
  }
  parts.push(`<div class="b-outline" style="grid-area:2/2/span ${n}/span ${n}"></div>`);
  for (const l of roomLabels(m)) {
    parts.push(`<div class="room-label${l.r === 0 ? ' inside' : ''}" style="grid-area:${l.r + 2}/${l.c + 2}/span 1/span ${l.len}"><span>${esc(p.rooms[l.id].name)}</span></div>`);
  }
  return parts.join('');
}

function updatePlay() {
  const p = state.puzzle;
  const t = state.turn;
  document.getElementById('board').innerHTML = boardHTML(p, state.model, t);
  document.getElementById('board-frame').dataset.tool = t.tool;
  for (const b of document.querySelectorAll('#tools [data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === t.tool));
  document.getElementById('roster').innerHTML = p.people.map((person, i) => `<button class="chip${t.selected === i ? ' selected' : ''}${t.placements[i] >= 0 ? ' placed' : ''}" data-action="select" data-person="${i}" aria-pressed="${t.selected === i}" aria-label="${esc(person.name)}${person.victim ? ' (Opfer)' : ''}">
      ${face(p, i)}<span class="chip-letter" style="--pc:${personColor(p, i)}">${esc(person.name[0])}</span><span class="chip-name">${esc(firstName(person.name))}</span>${person.victim ? '<span class="chip-tag">Opfer</span>' : ''}
    </button>`).join('');
  for (const card of document.querySelectorAll('.scard[data-person]')) card.classList.toggle('selected', Number(card.dataset.person) === t.selected);
  document.getElementById('accuse-btn').classList.toggle('ready', t.placements.every(x => x >= 0));
}

// Holt die Hinweiskarte einer Person ins Bild – am Handy durch Wischen der Kartenreihe.
function revealCard(i) {
  const strip = document.getElementById('clues');
  const card = strip?.querySelector(`.scard[data-person="${i}"]`);
  if (!card) return;
  if (strip.scrollWidth > strip.clientWidth) {
    const left = strip.scrollLeft + card.getBoundingClientRect().left - strip.getBoundingClientRect().left - 16;
    strip.scrollTo({ left, behavior: 'smooth' });
  } else {
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function renderClues() {
  const p = state.puzzle;
  const m = state.model;
  const t = state.turn;
  const fmt = {
    person: (name, i) => `<b class="pname" style="--pc:${personColor(p, i)}">${esc(name)}</b>`,
    room: (at, id) => `<span class="rname" style="--tint:${roomStyle(m, id).tint}">${esc(at)}</span>`,
  };
  let bubble = 0;
  const story = `<article class="scard story">
    <h3>Fall ${p.number}: ${esc(p.title)}</h3>
    <p>${esc(p.intro)}</p>
    <p class="rules-hint"><button class="link" data-action="rules">Spielregeln</button><span class="swipe-hint"> · Wische für die Hinweise →</span></p>
  </article>`;
  document.getElementById('clues').innerHTML = story + p.people.map((person, i) => {
    const own = p.clues.map((clue, k) => ({ clue, k })).filter(x => x.clue.p === i);
    const color = person.victim ? VICTIM_BUBBLE : BUBBLES[bubble++ % BUBBLES.length];
    return `<article class="scard${person.victim ? ' victim' : ''}${t.selected === i ? ' selected' : ''}" data-person="${i}" style="--bubble:${color}">
      ${polaroid(p, i, '', 'select')}
      <div class="bubble">
        ${person.victim ? '<p class="victim-label"><strong>Das Opfer.</strong> Genau eine weitere Person war mit im Raum.</p>' : ''}
        <ul>${own.map(({ clue, k }) => `<li><button class="clue${t.struck.has(k) ? ' done' : ''}" data-action="strike" data-clue="${k}">${clueText(p, clue, fmt)}</button></li>`).join('')}</ul>
      </div>
    </article>`;
  }).join('');
}

function remember(t) {
  t.history.push({ placements: t.placements.slice(), marks: new Set(t.marks), notes: new Set(t.notes) });
  if (t.history.length > 200) t.history.shift();
}

function clearNotesAt(t, cell) {
  for (const key of [...t.notes]) if (key.startsWith(`${cell}:`)) t.notes.delete(key);
}

function onCell(i) {
  const m = state.model;
  const t = state.turn;
  const who = t.placements.indexOf(i);
  if (t.tool === 'mark') {
    if (who >= 0) return toast('Hier steht schon jemand.');
    remember(t);
    if (t.marks.has(i)) {
      t.marks.delete(i);
    } else {
      t.marks.add(i);
      clearNotesAt(t, i);
    }
    return updatePlay();
  }
  if (t.tool === 'note') {
    if (who >= 0) return toast('Hier steht schon jemand.');
    if (!m.occupiable[i]) return toast(`Auf ${OBJECT_TYPES[m.obj[i]].dat} kann niemand stehen.`);
    if (t.selected < 0) return toast('Wähle zuerst unten eine Person für die Notiz aus.');
    remember(t);
    const key = `${i}:${t.selected}`;
    if (t.notes.has(key)) {
      t.notes.delete(key);
    } else {
      t.notes.add(key);
      t.marks.delete(i);
    }
    return updatePlay();
  }
  if (who >= 0) {
    // Erst antippen wählt die Person aus, zweites Antippen nimmt sie vom Plan.
    if (t.selected === who) {
      remember(t);
      t.placements[who] = -1;
    } else {
      t.selected = who;
      revealCard(who);
    }
    return updatePlay();
  }
  if (!m.occupiable[i]) return toast(`Auf ${OBJECT_TYPES[m.obj[i]].dat} kann niemand stehen.`);
  if (t.selected < 0) return toast('Wähle zuerst unten eine Person aus.');
  remember(t);
  t.placements[t.selected] = i;
  t.marks.delete(i);
  t.selected = -1;
  updatePlay();
}

function selectPerson(i) {
  const t = state.turn;
  if (t.tool === 'mark') t.tool = 'place';
  t.selected = t.selected === i ? -1 : i;
  if (t.selected >= 0) revealCard(i);
  updatePlay();
}

function undo() {
  const t = state.turn;
  const last = t.history.pop();
  if (!last) return toast('Nichts zum Rückgängigmachen.');
  Object.assign(t, last);
  t.selected = -1;
  updatePlay();
}

async function clearBoard() {
  const t = state.turn;
  if (t.placements.every(x => x < 0) && !t.marks.size && !t.notes.size) return;
  if (!(await ask({ title: 'Plan leeren?', text: 'Alle Personen, Notizen und Kreuze werden entfernt. Die Uhr läuft weiter.', ok: 'Leeren', danger: true }))) return;
  remember(t);
  t.placements.fill(-1);
  t.marks.clear();
  t.notes.clear();
  t.selected = -1;
  updatePlay();
}

function closeSheet() {
  document.getElementById('sheet')?.remove();
}

function openAccuse() {
  const p = state.puzzle;
  const t = state.turn;
  const missing = t.placements.filter(x => x < 0).length;
  if (missing) return toast(`Setze zuerst alle Personen auf den Plan – es ${missing === 1 ? 'fehlt noch eine' : `fehlen noch ${missing}`}.`);
  let backdrop = document.getElementById('sheet');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'sheet-backdrop';
    backdrop.id = 'sheet';
    backdrop.dataset.action = 'close-sheet';
    backdrop.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"></div>';
    document.querySelector('.screen.play').append(backdrop);
  }
  const victim = p.people[victimIndex(p)];
  // Nur den Inhalt tauschen, damit das Blatt beim Auswählen nicht neu einfliegt.
  backdrop.firstElementChild.innerHTML = `
    <h2 id="sheet-title">Anklage</h2>
    <p>Wer war mit ${esc(victim.name)} allein in einem Raum?</p>
    <div class="suspects">${p.people.map((x, i) => (x.victim ? '' : `<button class="suspect${t.accused === i ? ' selected' : ''}" data-action="pick-suspect" data-person="${i}">${face(p, i)}<span>${esc(x.name)}</span></button>`)).join('')}</div>
    <button class="btn primary big" data-action="submit" ${t.accused < 0 ? 'disabled' : ''}>${t.accused < 0 ? 'Verdächtige Person wählen' : `${esc(p.people[t.accused].name)} anklagen`}</button>
    <p class="fine">Plan und Anklage müssen stimmen. Jeder Fehlversuch kostet ${PENALTY_MS / 1000} Sekunden.</p>
    <button class="btn ghost wide" data-action="close-sheet">Weiter ermitteln</button>`;
}

function submitSolution() {
  const t = state.turn;
  closeSheet();
  if (isCorrect(state.puzzle, t.placements, t.accused)) return finishTurn(true);
  t.penaltyMs += PENALTY_MS;
  t.misses++;
  t.accused = -1;
  toast(`Das stimmt noch nicht. +${PENALTY_MS / 1000} Sekunden Strafzeit.`, 'bad');
  const frame = document.getElementById('board-frame');
  frame.classList.remove('shake');
  void frame.offsetWidth;
  frame.classList.add('shake');
  const timer = document.getElementById('timer');
  timer.classList.add('penalty');
  setTimeout(() => timer.classList.remove('penalty'), 1400);
}

async function giveUp() {
  const multi = state.session.mode === 'multi';
  const sure = await ask({
    title: 'Aufgeben?',
    text: multi ? 'Deine Zeit wird nicht gewertet, danach ist die nächste Person dran.' : 'Die Zeit wird nicht gewertet und die Auflösung wird gezeigt.',
    ok: 'Aufgeben',
    cancel: 'Weiter ermitteln',
    danger: true,
  });
  if (sure && state.turn) finishTurn(false);
}

function finishTurn(solved) {
  const p = state.puzzle;
  const s = state.session;
  const t = state.turn;
  const player = s.players[s.current];
  const totalMs = elapsed(t);
  stopTimer();
  player.result = { solved, totalMs, penaltyMs: t.penaltyMs, misses: t.misses };
  if (solved) {
    Object.assign(player.result, store.addEntry(p.id, { name: player.name, totalMs, penaltyMs: t.penaltyMs, misses: t.misses, mode: s.mode }));
  }
  state.turn = null;
  go(s.mode === 'multi' ? 'turnDone' : 'results');
}

function turnDoneHTML() {
  const s = state.session;
  const player = s.players[s.current];
  const r = player.result;
  const next = s.players[s.current + 1];
  return `<main class="screen center turn-done">
    <div class="stamp ${r.solved ? 'ok' : 'bad'}">${r.solved ? 'Gelöst' : 'Aufgegeben'}</div>
    <h1>${esc(player.name)}</h1>
    ${r.solved
      ? `<p class="big-time">${formatTime(r.totalMs)}</p>
         <p class="muted">${r.misses ? `inklusive ${plural(r.misses, 'Fehlversuch', 'Fehlversuche')} (+${r.penaltyMs / 1000} s)` : 'Ohne einen einzigen Fehlversuch!'}</p>`
      : '<p class="muted">Keine Zeit gewertet.</p>'}
    <p class="hint">Psst – nichts verraten! Die Auflösung gibt es, wenn alle fertig sind.</p>
    <button class="btn primary big" data-action="next-turn">${next ? `Weiter: ${esc(next.name)} ist dran` : 'Zur Auswertung'}</button>
  </main>`;
}

function nextTurn() {
  const s = state.session;
  if (s.current < s.players.length - 1) {
    s.current++;
    go('handover');
  } else {
    go('results');
  }
}

async function abortSession() {
  const s = state.session;
  if (s.players.some(x => x.result)) {
    const sure = await ask({ title: 'Runde abbrechen?', text: 'Bereits gelöste Zeiten bleiben in der Rangliste, die Runde wird aber nicht ausgewertet.', ok: 'Runde abbrechen', cancel: 'Zurück', danger: true });
    if (!sure) return;
  }
  state.session = null;
  go('setup');
}

function resultsHTML() {
  const p = state.puzzle;
  const m = state.model;
  const s = state.session;
  const v = victimIndex(p);
  const killer = esc(p.people[p.murderer].name);
  const crimeRoom = m.room[p.solution[v]];
  const score = x => (x.result.solved ? x.result.totalMs : Infinity);
  const ranked = s.players.slice().sort((a, b) => (score(a) === score(b) ? 0 : score(a) - score(b)));
  const medals = ['🥇', '🥈', '🥉'];
  // Platz jetzt nachschlagen – spätere Spieler können frühere noch überholt haben.
  const standings = store.getEntries(p.id).map(e => e.id);
  let place = 0;
  const heading = s.mode === 'multi' ? 'Auswertung' : s.players[0].result.solved ? 'Fall gelöst!' : 'Fall ungelöst';
  return `<main class="screen results">
    <nav class="topnav"><button class="link" data-action="home">‹ Alle Fälle</button></nav>
    <p class="eyebrow">Fall ${p.number} · ${esc(p.title)}</p>
    <h1>${heading}</h1>
    <ol class="ranking">${ranked.map(pl => {
      const r = pl.result;
      if (!r.solved) return `<li class="dnf"><span class="medal">–</span><span class="r-name">${esc(pl.name)}</span><span class="r-time">aufgegeben</span></li>`;
      place++;
      const rank = standings.indexOf(r.id) + 1;
      const meta = [r.misses ? plural(r.misses, 'Fehlversuch', 'Fehlversuche') : 'fehlerfrei'];
      if (rank) meta.push(rank === 1 ? 'Bestzeit für diesen Fall!' : `Platz ${rank} der Rangliste`);
      return `<li><span class="medal">${medals[place - 1] ?? place}</span><span class="r-name">${esc(pl.name)}</span><span class="r-time">${formatTime(r.totalMs)}</span><span class="r-meta">${meta.join(' · ')}</span></li>`;
    }).join('')}</ol>
    <section class="reveal">
      <div class="reveal-head">
        ${polaroid(p, p.murderer, ' culprit')}
        <div>
          <h2>Die Auflösung</h2>
          <p>${killer} war ${esc(p.rooms[crimeRoom].at)} allein mit ${esc(p.people[v].name)}. <strong>${killer} ist es gewesen.</strong></p>
        </div>
      </div>
      <div class="board-frame static"><div class="board" style="--n:${p.size}">${boardHTML(p, m, { placements: p.solution, crimeRoom, interactive: false })}</div></div>
    </section>
    <div class="actions">
      <button class="btn primary" data-action="rematch">Nächster Fall${s.mode === 'multi' ? ' – gleiche Runde' : ''}</button>
      <button class="btn ghost" data-action="leaderboard-case">Rangliste</button>
    </div>
  </main>`;
}

function rematch() {
  const s = state.session;
  const next = PUZZLES[(PUZZLES.indexOf(state.puzzle) + 1) % PUZZLES.length];
  openCase(next.id, { mode: s.mode, names: s.players.map(x => x.name) });
}

function leaderboardList(entries, highlight = new Set()) {
  return `<ol class="lb">${entries.map((e, k) => `<li class="${highlight.has(e.id) ? 'mine' : ''}">
    <span class="lb-rank">${k + 1}</span>
    <span class="lb-name">${esc(e.name)}</span>
    <span class="lb-time">${formatTime(e.totalMs)}</span>
    <span class="lb-meta">${formatDate(e.date)}${e.misses ? ` · ${plural(e.misses, 'Fehlversuch', 'Fehlversuche')}` : ''}${e.mode === 'multi' ? ' · Duell' : ''}</span>
  </li>`).join('')}</ol>`;
}

function leaderboardHTML() {
  const p = PUZZLES.find(x => x.id === state.lbCase) ?? PUZZLES[0];
  const entries = store.getEntries(p.id);
  const mine = new Set((state.session?.players ?? []).map(x => x.result?.id).filter(Boolean));
  return `<main class="screen leaderboard">
    <nav class="topnav"><button class="link" data-action="back-from-lb">‹ Zurück</button></nav>
    <h1>Rangliste</h1>
    <label class="select-wrap"><span>Fall</span>
      <select id="lb-case">${DIFFICULTIES.map(d => `<optgroup label="${d}">${PUZZLES.filter(x => x.difficulty === d).map(x => `<option value="${x.id}"${x.id === p.id ? ' selected' : ''}>Fall ${x.number} · ${esc(x.title)}${store.bestEntry(x.id) ? ' ✓' : ''}</option>`).join('')}</optgroup>`).join('')}</select>
    </label>
    ${entries.length ? leaderboardList(entries.slice(0, 20), mine) : '<p class="empty">Noch keine Zeiten für diesen Fall. Wer löst ihn als Erstes?</p>'}
    <div class="actions">
      <button class="btn primary" data-action="play-lb-case">Diesen Fall spielen</button>
      ${entries.length ? '<button class="btn ghost danger" data-action="clear-lb">Rangliste löschen</button>' : ''}
    </div>
  </main>`;
}

async function clearLeaderboard() {
  const p = PUZZLES.find(x => x.id === state.lbCase);
  const sure = await ask({ title: 'Rangliste löschen?', text: `Alle Zeiten für „${p.title}“ werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.`, ok: 'Löschen', danger: true });
  if (!sure) return;
  store.clearEntries(p.id);
  render();
}

function showRules() {
  const el = document.createElement('div');
  el.className = 'overlay';
  el.dataset.action = 'close-overlay';
  el.innerHTML = `<div class="modal rules" role="dialog" aria-modal="true" aria-labelledby="rules-title">
    <h2 id="rules-title">So wird ermittelt</h2>
    <ol>
      <li>Auf dem Grundriss befinden sich alle Verdächtigen und das Opfer – jede Person auf genau einem Feld.</li>
      <li><strong>In jeder Reihe und jeder Spalte steht genau eine Person.</strong></li>
      <li>Man steht auf leeren Feldern oder Teppichen oder sitzt auf Stühlen. Tische, Pflanzen und Regale sind tabu.</li>
      <li>Alle Hinweise stimmen. <em>Neben</em> heißt: direkt angrenzend (links, rechts, oben, unten) im selben Raum. <em>An einer Außenwand</em> heißt: am Rand des Plans.</li>
      <li><strong>Der Mörder ist die einzige Person, die mit dem Opfer allein in einem Raum war.</strong></li>
    </ol>
    ${legendHTML()}
    <h3>Bedienung</h3>
    <p><em>Setzen:</em> Person unten antippen, dann ein Feld. Eine gesetzte Person einmal antippen wählt sie aus (zum Verschieben), zweimal nimmt sie vom Plan.</p>
    <p><em>Notiz:</em> Person wählen und beliebig viele Felder antippen – ihr Anfangsbuchstabe markiert mögliche Orte. Mehrere Notizen auf einem Feld rutschen in die Ecken.</p>
    <p><em>✕:</em> schließt ein Feld für alle aus. Hinweise lassen sich durch Antippen abhaken. Stehen alle Personen, geht es zur <em>Anklage</em>.</p>
    <h3>Gegeneinander</h3>
    <p>Alle lösen nacheinander denselben Fall. Die Uhr stoppt erst, wenn Plan und Anklage stimmen – jeder Fehlversuch kostet ${PENALTY_MS / 1000} Sekunden. Die schnellste Zeit gewinnt und landet in der Rangliste.</p>
    <button class="btn primary wide" data-action="close-overlay">Verstanden</button>
  </div>`;
  app.append(el);
}

// --- Ereignisse ------------------------------------------------------------

const ACTIONS = {
  home: () => go('home'),
  rules: showRules,
  'close-overlay': (el, e) => {
    if (el.classList.contains('overlay') && e.target !== el) return;
    el.closest('.overlay').remove();
  },
  leaderboard: () => {
    state.lbReturn = 'home';
    go('leaderboard');
  },
  'open-case': el => openCase(el.dataset.id),
  level: el => {
    state.level = el.dataset.level;
    store.setPrefs({ level: state.level });
    render();
  },
  legend: el => {
    const tip = el.closest('.legend-tip');
    const open = tip.classList.toggle('open');
    el.setAttribute('aria-expanded', String(open));
  },
  mode: el => {
    setMode(el.dataset.mode);
    render();
  },
  'add-player': () => {
    if (state.setup.names.length >= MAX_PLAYERS) return;
    state.setup.names.push('');
    render();
    [...document.querySelectorAll('.player-input')].pop()?.focus();
  },
  'remove-player': el => {
    state.setup.names.splice(Number(el.dataset.index), 1);
    render();
  },
  'shuffle-players': () => {
    state.setup.names = shuffle(state.setup.names);
    render();
  },
  start: startSession,
  'begin-turn': () => {
    state.turn = newTurn();
    go('play');
  },
  'abort-session': abortSession,
  cell: el => onCell(Number(el.dataset.cell)),
  select: el => selectPerson(Number(el.dataset.person)),
  tool: el => {
    state.turn.tool = el.dataset.tool;
    if (el.dataset.tool === 'mark') state.turn.selected = -1;
    updatePlay();
  },
  undo,
  clear: clearBoard,
  strike: el => {
    const k = Number(el.dataset.clue);
    const { struck } = state.turn;
    if (struck.has(k)) struck.delete(k);
    else struck.add(k);
    el.classList.toggle('done', struck.has(k));
  },
  accuse: openAccuse,
  'pick-suspect': el => {
    state.turn.accused = Number(el.dataset.person);
    openAccuse();
  },
  'close-sheet': (el, e) => {
    if (el.id === 'sheet' && e.target !== el) return;
    closeSheet();
  },
  submit: submitSolution,
  'give-up': giveUp,
  'next-turn': nextTurn,
  rematch,
  'leaderboard-case': () => {
    state.lbCase = state.puzzle.id;
    state.lbReturn = 'results';
    go('leaderboard');
  },
  'back-from-lb': () => go(state.lbReturn === 'results' && state.session ? 'results' : 'home'),
  'play-lb-case': () => openCase(state.lbCase),
  'clear-lb': clearLeaderboard,
};

app.addEventListener('click', e => {
  // Offene Legende schließt sich beim Tippen daneben – ohne dass dabei ein Feld ausgelöst wird.
  const openTip = document.querySelector('.legend-tip.open');
  if (openTip && !e.target.closest('.legend-tip')) {
    openTip.classList.remove('open');
    openTip.querySelector('.legend-btn').setAttribute('aria-expanded', 'false');
    return;
  }
  const el = e.target.closest('[data-action]');
  if (el && !el.disabled) ACTIONS[el.dataset.action]?.(el, e);
});

app.addEventListener('input', e => {
  if (e.target.matches('.player-input')) state.setup.names[Number(e.target.dataset.index)] = e.target.value;
});

app.addEventListener('change', e => {
  if (e.target.id !== 'lb-case') return;
  state.lbCase = e.target.value;
  render();
});

app.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('.player-input')) e.target.blur();
});

render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
