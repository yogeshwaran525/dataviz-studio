/* Small helpers: text measuring, colour maths, reading numbers and dates */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let FONT = "Overpass,Arial,sans-serif";
const mctx = document.createElement('canvas').getContext('2d');
const tw = (t, s = 13, w = 400) => { mctx.font = `${w} ${s}px ${FONT}`; return mctx.measureText(t).width; };
const fit = (t, max, s, w) => {
  t = String(t);
  if (tw(t, s, w) <= max) return t;
  while (t.length > 1 && tw(t + '…', s, w) > max) t = t.slice(0, -1);
  return t.length > 1 ? t + '…' : '';
};
const r1 = n => Math.round(n * 100) / 100;
const sum = a => a.reduce((x, y) => x + (y || 0), 0);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const on = h => { const l = lum(h); return 1.05 / (l + .05) >= (l + .05) / .058 ? '#ffffff' : '#17151f'; };

/* Reads "1,234", "₹4.2 Cr", "(300)", "18%", "1.2M". Returns null when it is not a number. */
const MULT = {k: 1e3, m: 1e6, b: 1e9, bn: 1e9, l: 1e5, cr: 1e7};
const num = s => {
  const m = String(s ?? '').trim().match(/^(\()?\s*([-−+])?\s*(?:rs\.?|inr|usd|eur|gbp)?\s*[₹$€£¥]?\s*([-−])?(\d[\d,\s]*\.?\d*|\.\d+)\s*(k|m|bn|b|l|cr|%)?\s*\)?$/i);
  if (!m) return null;
  const v = parseFloat(m[4].replace(/[,\s]/g, '')) * (MULT[(m[5] || '').toLowerCase()] || 1);
  return m[1] || /[-−]/.test(m[2] || '') || m[3] ? -v : v;
};
/* Dates: 2026-01-31, 31/01/2026 (day first), 31 Jan 2026 */
const date = s => {
  s = String(s ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return Date.UTC(m[1], m[2] - 1, m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return Date.UTC(m[3], m[2] - 1, m[1]);
  if (!/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(s) || !/\d/.test(s)) return null;
  const d = new Date(s);
  return isNaN(d) ? null : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};
const dfmt = (t, o = {day: 'numeric', month: 'short'}) => new Date(t).toLocaleDateString('en-GB', {...o, timeZone: 'UTC'});
const nice = (lo, hi, n = 5) => {
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find(m => m * p >= raw) * p;
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st - 1e-9) * st, t = [];
  for (let v = a; v <= b + st / 2; v += st) t.push(+v.toPrecision(12));
  return t;
};
const arc = (cx, cy, r0, r, a0, a1) => {
  a1 = Math.min(a1, a0 + Math.PI * 2 - 1e-3);
  const p = (q, a) => `${r1(cx + q * Math.sin(a))} ${r1(cy - q * Math.cos(a))}`, b = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r, a0)}A${r} ${r} 0 ${b} 1 ${p(r, a1)}` + (r0 ? `L${p(r0, a1)}A${r0} ${r0} 0 ${b} 0 ${p(r0, a0)}Z` : `L${cx} ${cy}Z`);
};
const parse = t => {
  t = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, ''); const l = t.split('\n')[0], d = l.includes('\t') ? '\t' : (l.match(/;/g) || []).length > (l.match(/,/g) || []).length ? ';' : ',', out = [[]]; let q = false, cur = '';
  for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"' && !cur) q = true; else if (ch === d) { out.at(-1).push(cur.trim()); cur = ''; } else if (ch === '\n') { out.at(-1).push(cur.trim()); cur = ''; out.push([]); } else cur += ch; }
  out.at(-1).push(cur.trim()); return out.filter(r => r.some(x => x));
};
