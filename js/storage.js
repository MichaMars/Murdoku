// Rangliste und Einstellungen – lokal auf dem Gerät (localStorage).
// Jeder Zugriff ist abgesichert: Im privaten Modus kann der Speicher fehlen.

const LEADERBOARD_KEY = 'mordsraetsel.leaderboard.v1';
const PREFS_KEY = 'mordsraetsel.prefs.v1';
const KEEP_PER_CASE = 50;

function read(key, fallback) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const byTime = (a, b) => a.totalMs - b.totalMs || a.date - b.date;

export function getEntries(caseId) {
  const list = read(LEADERBOARD_KEY, {})[caseId];
  return Array.isArray(list) ? list.slice().sort(byTime) : [];
}

export const bestEntry = caseId => getEntries(caseId)[0] ?? null;

// Gibt den Platz (1-basiert) und die ID des neuen Eintrags zurück.
export function addEntry(caseId, { name, totalMs, penaltyMs = 0, misses = 0, mode = 'solo' }) {
  const all = read(LEADERBOARD_KEY, {});
  const entry = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, name, totalMs, penaltyMs, misses, mode, date: Date.now() };
  const list = [...(Array.isArray(all[caseId]) ? all[caseId] : []), entry].sort(byTime);
  const rank = list.indexOf(entry) + 1;
  all[caseId] = list.slice(0, KEEP_PER_CASE);
  const saved = write(LEADERBOARD_KEY, all);
  return { id: entry.id, rank, saved };
}

export function clearEntries(caseId) {
  const all = read(LEADERBOARD_KEY, {});
  delete all[caseId];
  write(LEADERBOARD_KEY, all);
}

export const getPrefs = () => read(PREFS_KEY, {});

export function setPrefs(patch) {
  write(PREFS_KEY, { ...getPrefs(), ...patch });
}
