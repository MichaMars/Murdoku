// Mordsrätsel – Grafiken: Möbel im 3D-Look und Porträts der Personen.
// Reine Zeichenketten ohne DOM, damit sie auch in den Tests prüfbar sind.

const INK = '#262a4a';

// Möbel als SVG-Symbole: von schräg oben gesehen, Licht von links oben,
// Oberseite hell, Vorderseite dunkel, weicher Schatten auf dem Boden.
const SHADOW = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#g-shadow)"/>`;

const BOOKS = [
  [19, 24, 6, 16, '#e2585f'], [26, 26, 5, 14, '#4a74c9'], [32, 23, 7, 17, '#f2b84e'], [40, 25, 5, 15, '#5aa36f'], [46, 28, 6, 12, '#8a5ad0'],
  [58, 25, 6, 15, '#2f9e8f'], [65, 23, 5, 17, '#e98a3c'], [71, 26, 6, 14, '#d0609c'],
  [19, 47, 7, 15, '#2f9e8f'], [27, 49, 5, 13, '#f2b84e'], [33, 46, 6, 16, '#4a74c9'], [44, 48, 5, 14, '#e2585f'], [50, 47, 7, 15, '#6a9f3a'], [62, 49, 5, 13, '#8a5ad0'], [68, 46, 6, 16, '#e98a3c'],
  [19, 70, 6, 14, '#8a5ad0'], [26, 68, 7, 16, '#e2585f'], [34, 71, 5, 13, '#5aa36f'], [46, 69, 6, 15, '#4a74c9'], [53, 70, 5, 14, '#f2b84e'], [59, 68, 7, 16, '#2f9e8f'], [71, 71, 6, 13, '#d0609c'],
];

const LEAF = 'M0 0C-10-9-11-27 0-40C11-27 10-9 0 0Z';
const LEAVES = [[-64, 0.78], [-36, 0.95], [-12, 1.02], [14, 0.98], [40, 0.9], [66, 0.74]];

const SYMBOLS = {
  // Stuhl: gepolsterter Sessel
  c: `${SHADOW(53, 88, 34, 8)}
    <rect x="25" y="72" width="7" height="15" rx="2" fill="#5a3b28" stroke="${INK}" stroke-width="2"/>
    <rect x="68" y="72" width="7" height="15" rx="2" fill="#5a3b28" stroke="${INK}" stroke-width="2"/>
    <rect x="22" y="9" width="56" height="42" rx="15" fill="url(#g-uph-dark)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M33 19Q50 12 67 19" fill="none" stroke="#ffe3a8" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>
    <circle cx="40" cy="30" r="1.8" fill="#b5751f"/><circle cx="50" cy="28" r="1.8" fill="#b5751f"/><circle cx="60" cy="30" r="1.8" fill="#b5751f"/>
    <rect x="27" y="62" width="46" height="15" rx="5" fill="#c9862a" stroke="${INK}" stroke-width="2.4"/>
    <rect x="27" y="40" width="46" height="28" rx="9" fill="url(#g-uph-light)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M34 47h20" stroke="#fff3cf" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <rect x="12" y="36" width="18" height="43" rx="8" fill="url(#g-uph-dark)" stroke="${INK}" stroke-width="2.4"/>
    <rect x="70" y="36" width="18" height="43" rx="8" fill="url(#g-uph-dark)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M17 42v14M75 42v14" stroke="#ffe3a8" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`,

  // Teppich: flach, mit sichtbarer Kante und Fransen
  r: `<rect x="9" y="24" width="82" height="58" rx="3" fill="#8f2f3e"/>
    <rect x="9" y="20" width="82" height="58" rx="3" fill="url(#g-rug)" stroke="${INK}" stroke-width="2.2"/>
    <rect x="15" y="26" width="70" height="46" rx="2" fill="none" stroke="#f6d9a0" stroke-width="2.5"/>
    <path d="M50 31L67 49L50 67L33 49Z" fill="#f6d9a0"/>
    <path d="M50 39L59 49L50 59L41 49Z" fill="#2f7f9b"/>
    <circle cx="22" cy="33" r="2.2" fill="#f6d9a0"/><circle cx="78" cy="33" r="2.2" fill="#f6d9a0"/>
    <circle cx="22" cy="65" r="2.2" fill="#f6d9a0"/><circle cx="78" cy="65" r="2.2" fill="#f6d9a0"/>
    <path d="M3 26h6M3 33h6M3 40h6M3 47h6M3 54h6M3 61h6M3 68h6M3 75h6M91 26h6M91 33h6M91 40h6M91 47h6M91 54h6M91 61h6M91 68h6M91 75h6" stroke="#f3e2bd" stroke-width="2" stroke-linecap="round"/>`,

  // Tisch: Holzplatte mit Zarge, Beinen, Buch und Tasse
  t: `${SHADOW(54, 85, 42, 10)}
    <rect x="16" y="50" width="8" height="33" rx="2" fill="#6b4630" stroke="${INK}" stroke-width="2"/>
    <rect x="76" y="50" width="8" height="33" rx="2" fill="#6b4630" stroke="${INK}" stroke-width="2"/>
    <rect x="9" y="47" width="82" height="11" rx="2.5" fill="url(#g-wood-front)" stroke="${INK}" stroke-width="2.4"/>
    <rect x="7" y="13" width="86" height="39" rx="4" fill="url(#g-wood-top)" stroke="${INK}" stroke-width="2.4"/>
    <path d="M14 22h26M50 20h34M12 33h16M38 35h48M18 44h36M62 44h20" stroke="#f0c896" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <g transform="rotate(-10 31 31)"><rect x="19" y="22" width="24" height="17" rx="1.5" fill="#4a74c9" stroke="${INK}" stroke-width="1.8"/><path d="M23 22v17" stroke="#2c4f99" stroke-width="2"/><path d="M27 27h12" stroke="#dfe8ff" stroke-width="1.4" stroke-linecap="round"/></g>
    <ellipse cx="70" cy="31" rx="8.5" ry="6.5" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
    <ellipse cx="70" cy="30.5" rx="5.3" ry="3.8" fill="#7a4a2c"/>`,

  // Pflanze: Terrakottatopf mit großen Blättern
  p: `${SHADOW(53, 90, 26, 6)}
    <g fill="url(#g-leaf)" stroke="#1f5e3a" stroke-width="2" stroke-linejoin="round">
      ${LEAVES.map(([a, s]) => `<path transform="translate(50 63) rotate(${a}) scale(${s})" d="${LEAF}"/>`).join('')}
    </g>
    <g stroke="#a8e6b8" stroke-width="1.6" stroke-linecap="round" opacity=".8">
      ${LEAVES.map(([a, s]) => `<path transform="translate(50 63) rotate(${a}) scale(${s})" d="M0-4V-33"/>`).join('')}
    </g>
    <path d="M33 66L67 66L62 90L38 90Z" fill="url(#g-pot)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="30" y="59" width="40" height="10" rx="3" fill="#ea9a70" stroke="${INK}" stroke-width="2.4"/>
    <path d="M40 72l-2 13" stroke="#f3b393" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`,

  // Regal: Bücherregal von vorne oben
  s: `${SHADOW(54, 91, 40, 7)}
    <path d="M12 16L88 16L84 7L16 7Z" fill="#c99566" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="12" y="16" width="76" height="75" rx="2" fill="url(#g-shelf)" stroke="${INK}" stroke-width="2.4"/>
    <rect x="17" y="20" width="66" height="67" fill="#3b281e"/>
    ${BOOKS.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}" stroke="${INK}" stroke-width="1.1"/>`).join('')}
    <rect x="76" y="27" width="5" height="13" rx="1" fill="#f2b84e" stroke="${INK}" stroke-width="1.1" transform="rotate(14 78 40)"/>
    <rect x="17" y="40" width="66" height="5" fill="#a77450" stroke="${INK}" stroke-width="1.4"/>
    <rect x="17" y="62" width="66" height="5" fill="#a77450" stroke="${INK}" stroke-width="1.4"/>`,
};

const GRADIENTS = `
  <radialGradient id="g-shadow"><stop offset="0" stop-color="#14162c" stop-opacity=".42"/><stop offset="1" stop-color="#14162c" stop-opacity="0"/></radialGradient>
  <linearGradient id="g-uph-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b84e"/><stop offset="1" stop-color="#d48f2c"/></linearGradient>
  <linearGradient id="g-uph-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcd98a"/><stop offset="1" stop-color="#efb24c"/></linearGradient>
  <linearGradient id="g-wood-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dcab78"/><stop offset="1" stop-color="#b98150"/></linearGradient>
  <linearGradient id="g-wood-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#946546"/><stop offset="1" stop-color="#714830"/></linearGradient>
  <linearGradient id="g-shelf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6a47"/><stop offset="1" stop-color="#6f472e"/></linearGradient>
  <linearGradient id="g-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fd08b"/><stop offset="1" stop-color="#2f8f55"/></linearGradient>
  <linearGradient id="g-pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e88a5c"/><stop offset="1" stop-color="#b3532f"/></linearGradient>
  <linearGradient id="g-rug" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9606f"/><stop offset="1" stop-color="#b13f4e"/></linearGradient>`;

// Einmal ins Dokument einfügen; die Felder verweisen dann per <use> darauf.
export const FURNITURE_SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${GRADIENTS}</defs>${Object.entries(SYMBOLS).map(([k, body]) => `<symbol id="f-${k}" viewBox="0 0 100 100">${body}</symbol>`).join('')}</svg>`;

export const furniture = (o, cls = 'furn') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><use href="#f-${o}"/></svg>`;

// --- Porträts ---------------------------------------------------------------

function hashString(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mixColor(a, b, t) {
  const pa = a.match(/\w\w/g).map(x => parseInt(x, 16));
  const pb = b.match(/\w\w/g).map(x => parseInt(x, 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const SKIN = [['#f7dcc6', '#e9bc9d'], ['#f0c6a2', '#dca27c'], ['#dcab84', '#c28b63'], ['#c38c62', '#a5704b'], ['#9c6a46', '#815437'], ['#71492f', '#5a3925']];
const HAIR = ['#2b2321', '#4a3226', '#6e4a2f', '#a8642f', '#e0b866', '#8e3f22', '#1f1f2a'];
const GREY = ['#b8b3ad', '#e6e2da', '#9d9893'];

const HAIR_F = {
  long: { back: 'M25 50C23 21 38 14 50 14C62 14 77 21 75 50C77 66 79 80 73 94L27 94C21 80 23 66 25 50Z', front: 'M29 45C29 27 40 20 52 20C64 20 72 28 71 45C66 33 56 28 46 30C39 32 33 38 29 45Z' },
  bob: { back: 'M25 48C23 21 38 14 50 14C62 14 77 21 75 48L76 66C70 69 64 66 64 61L36 61C36 66 30 69 24 66Z', front: 'M29 42C30 26 42 20 54 21C65 22 72 30 71 42C63 34 50 32 29 42Z' },
  bun: { back: 'M41 17a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z', front: 'M29 45C27 26 39 19 50 19C62 19 73 26 71 45C68 34 61 29 50 29C40 29 32 34 29 45Z' },
  pony: { back: 'M64 26C84 28 87 56 78 74C75 60 72 46 62 36Z', front: 'M29 45C27 26 39 19 50 19C62 19 73 26 71 45C67 35 58 28 49 29C40 30 33 36 29 45Z' },
  curls: { curls: true },
};
const HAIR_M = {
  short: { front: 'M29 46C27 26 38 19 50 19C63 19 73 26 71 46C69 37 63 32 55 31C47 33 36 34 29 46Z' },
  side: { front: 'M29 47C26 24 40 17 53 18C66 19 74 28 71 45C68 36 63 31 57 30C54 34 44 38 29 47Z' },
  quiff: { front: 'M30 44C28 26 36 15 51 13C61 12 72 17 72 30C72 36 70 40 70 44C66 34 58 30 50 30C42 30 34 34 30 44Z' },
  buzz: { front: 'M30 42C29 28 39 22 50 22C61 22 71 28 70 42C66 34 59 31 50 31C41 31 34 34 30 42Z', thin: true },
  bald: { sides: true },
  curls: { curls: true },
};

function curlsPath(cx, cy, r, from, to, count) {
  let d = '';
  for (let k = 0; k < count; k++) {
    const a = ((from + ((to - from) * k) / (count - 1)) * Math.PI) / 180;
    const x = cx + Math.cos(a) * r, y = cy - Math.sin(a) * r;
    d += `M${(x - 7).toFixed(1)} ${y.toFixed(1)}a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z`;
  }
  return d;
}

// Erzeugt zu jedem Namen immer dasselbe Gesicht. look: 'f' oder 'm' (nur Frisur/Bart).
export function avatar(person, color, { crop = false } = {}) {
  const rand = rng(hashString(person.name));
  const pick = list => list[Math.floor(rand() * list.length)];
  const chance = p => rand() < p;
  const [skin, shade] = pick(SKIN);
  const older = person.victim ? chance(0.6) : chance(0.18);
  const hair = older ? pick(GREY) : pick(HAIR);
  const styles = person.look === 'f' ? HAIR_F : HAIR_M;
  const style = styles[pick(Object.keys(styles))];
  const bg = mixColor(color, '#ffffff', 0.72);
  const shirtDark = mixColor(color, '#000000', 0.25);
  const brow = pick(['M37 41Q42 38 46 40.5M54 40.5Q58 38 63 41', 'M37 40.5L46 40M54 40L63 40.5', 'M37 42Q42 39.5 46 39.5M54 39.5Q58 39.5 63 42']);
  const mouth = pick([
    `<path d="M44 60Q50 65 56 60" fill="none" stroke="#7a2f35" stroke-width="2.3" stroke-linecap="round"/>`,
    `<path d="M45 61H55" fill="none" stroke="#7a2f35" stroke-width="2.3" stroke-linecap="round"/>`,
    `<path d="M45 61Q51 64 56 59" fill="none" stroke="#7a2f35" stroke-width="2.3" stroke-linecap="round"/>`,
    `<path d="M43.5 59.5Q50 60.5 56.5 59.5Q55 66 50 66Q45 66 43.5 59.5Z" fill="#7a2f35"/><path d="M45.5 60.5H54.5" stroke="#fff" stroke-width="1.6"/>`,
  ]);
  const parts = [`<rect width="100" height="100" fill="${bg}"/>`, `<circle cx="78" cy="20" r="26" fill="#fff" opacity=".25"/>`];
  if (style.back) parts.push(`<path d="${style.back}" fill="${hair}"/>`);
  parts.push(
    `<path d="M10 100C12 80 30 71 50 71C70 71 88 80 90 100Z" fill="${color}"/>`,
    `<path d="M40 72L50 83L60 72" fill="none" stroke="${shirtDark}" stroke-width="3" stroke-linejoin="round"/>`,
    `<rect x="43" y="60" width="14" height="15" rx="5" fill="${shade}"/>`,
    `<ellipse cx="30" cy="48" rx="4.5" ry="6.5" fill="${shade}"/><ellipse cx="70" cy="48" rx="4.5" ry="6.5" fill="${shade}"/>`,
    `<ellipse cx="50" cy="46" rx="20.5" ry="23.5" fill="${skin}"/>`,
    `<path d="M50 22.5A20.5 23.5 0 0 1 50 69.5A16 23.5 0 0 0 50 22.5Z" fill="${shade}" opacity=".35"/>`,
    `<circle cx="38" cy="56" r="4.2" fill="#ef7f7f" opacity=".22"/><circle cx="62" cy="56" r="4.2" fill="#ef7f7f" opacity=".22"/>`,
    `<ellipse cx="42" cy="48" rx="2.4" ry="2.9" fill="#1f2240"/><ellipse cx="58" cy="48" rx="2.4" ry="2.9" fill="#1f2240"/>`,
    `<circle cx="42.8" cy="47" r=".8" fill="#fff"/><circle cx="58.8" cy="47" r=".8" fill="#fff"/>`,
    `<path d="${brow}" fill="none" stroke="${older ? mixColor(hair, '#000000', 0.25) : hair}" stroke-width="2.4" stroke-linecap="round"/>`,
    `<path d="M50 49Q47.5 55 50.5 56" fill="none" stroke="${shade}" stroke-width="2" stroke-linecap="round"/>`,
    mouth,
  );
  if (person.look === 'm' && chance(0.45)) {
    const beard = pick([
      `M30 50C31 66 40 74 50 74C60 74 69 66 70 50C67 58 61 63 55 63L45 63C39 63 33 58 30 50Z`,
      `M45 63C46 70 54 70 55 63C53 65.5 47 65.5 45 63Z`,
      '',
    ]);
    if (beard) parts.push(`<path d="${beard}" fill="${hair}"/>`);
    parts.push(`<path d="M42.5 58.5C45.5 55 49 56 50 57.5C51 56 54.5 55 57.5 58.5C54 60.5 51 59.5 50 59C49 59.5 46 60.5 42.5 58.5Z" fill="${hair}"/>`);
  }
  if (style.front) parts.push(`<path d="${style.front}" fill="${hair}"${style.thin ? ' opacity=".7"' : ''}/>`);
  if (style.curls) parts.push(`<path d="${curlsPath(50, 40, 19, 175, 5, 9)}" fill="${hair}"/>`);
  if (style.sides) parts.push(`<path d="M29 40C28 46 29 50 31 53L33 44Z M71 40C72 46 71 50 69 53L67 44Z" fill="${hair}"/>`);
  if (person.look === 'f' && chance(0.35)) parts.push(`<circle cx="30" cy="56" r="2.2" fill="#f2c14e"/><circle cx="70" cy="56" r="2.2" fill="#f2c14e"/>`);
  if (chance(0.3)) {
    const lens = chance(0.5)
      ? '<circle cx="42" cy="48" r="6.2"/><circle cx="58" cy="48" r="6.2"/>'
      : '<rect x="35" y="43" width="13" height="10" rx="3"/><rect x="52" y="43" width="13" height="10" rx="3"/>';
    parts.push(`<g fill="#ffffff" fill-opacity=".25" stroke="#1f2240" stroke-width="2">${lens}</g><path d="M48 48H52" stroke="#1f2240" stroke-width="2"/>`);
  }
  const viewBox = crop ? '20 16 60 60' : '0 0 100 100';
  return `<svg class="avatar" viewBox="${viewBox}" aria-hidden="true">${parts.join('')}</svg>`;
}
