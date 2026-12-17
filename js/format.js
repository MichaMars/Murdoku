// Kleine Formatierungshelfer ohne DOM-Abhängigkeit.

// 125300 → "2:05,3"; ab einer Stunde "1:02:05,3".
export function formatTime(ms) {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  const t = tenths % 10;
  const s = Math.floor(tenths / 10) % 60;
  const minutes = Math.floor(tenths / 600);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss},${t}` : `${m}:${ss},${t}`;
}

export function formatDate(ts) {
  return new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, ch => ESCAPES[ch]);
