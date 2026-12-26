/* A small .xlsx reader with no outside library. An .xlsx file is a zip of XML files:
   unzip with the browser's own DecompressionStream, then read the cells. */
const unzip = async buf => {
  const v = new DataView(buf), n = buf.byteLength, dec = new TextDecoder(); let e = n - 22; while (e >= 0 && e > n - 65558 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw Error('zip'); const files = {}; let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) { if (v.getUint32(p, true) !== 0x02014b50) throw Error('zip'); const nl = v.getUint16(p + 28, true), name = dec.decode(new Uint8Array(buf, p + 46, nl)); files[name] = {m: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true)}; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  return async name => {
    const f = files[name]; if (!f) return null; const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = new Uint8Array(buf, s, f.size); if (!f.m) return dec.decode(raw);
    const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = new TextDecoder(); let t = '', size = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) return t + out.decode(); if ((size += value.length) > 6e7) { rd.cancel(); throw Error('big'); } t += out.decode(value, {stream: true}); }
  };
};
const colNo = r => { let n = 0; for (const ch of r) { const k = ch.charCodeAt(0) - 64; if (k < 1 || k > 26) break; n = n * 26 + k; } return n - 1; };
const readXlsx = async buf => {
  const get = await unzip(buf), xml = async n => { const t = await get(n); return t == null ? null : new DOMParser().parseFromString(t, 'application/xml'); }, all = (d, t) => d ? [...d.getElementsByTagNameNS('*', t)] : [];
  const wb = await xml('xl/workbook.xml'); if (!wb) throw Error('zip'); const rel = {}; all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => { const t = r.getAttribute('Target'); rel[r.getAttribute('Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t; });
  const text = el => all(el, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''), shared = all(await xml('xl/sharedStrings.xml'), 'si').map(text);
  const st = await xml('xl/styles.xml'), codes = {}; all(st, 'numFmt').forEach(f => { codes[f.getAttribute('numFmtId')] = f.getAttribute('formatCode') || ''; });
  const kinds = all(all(st, 'cellXfs')[0], 'xf').map(x => { const id = +x.getAttribute('numFmtId'), f = (codes[id] || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); if (id === 9 || id === 10 || f.includes('%')) return '%'; if ((id >= 18 && id <= 21) || (id >= 45 && id <= 47)) return 't'; if (id === 17) return 'my'; if ((id >= 14 && id <= 22) || /[dy]/i.test(f)) return /d/i.test(f) || id !== 17 && !f ? 'd' : /m/i.test(f) ? 'my' : 'd'; return ''; });
  const base = all(wb, 'workbookPr')[0]?.getAttribute('date1904') === '1' || all(wb, 'workbookPr')[0]?.getAttribute('date1904') === 'true' ? 1462 : 0, sheets = [];
  for (const s of all(wb, 'sheet')) {
    if ((s.getAttribute('state') || 'visible') !== 'visible') continue; const id = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id'), d = await xml(rel[id] || ''), rows = []; if (!d) continue;
    let y = -1; for (const r of all(d, 'row')) { y = r.getAttribute('r') ? r.getAttribute('r') - 1 : y + 1; if (y >= 5000) break; let x = -1; const out = rows[y] = [];
      for (const c of all(r, 'c')) { const ref = c.getAttribute('r'); x = ref ? colNo(ref) : x + 1; if (x > 199) continue; const t = c.getAttribute('t'), raw = all(c, 'v')[0]?.textContent ?? '';
        if (t === 's') out[x] = shared[+raw] ?? ''; else if (t === 'inlineStr') out[x] = text(c); else if (t === 'e') out[x] = ''; else if (t === 'b') out[x] = raw === '1' ? 'Yes' : 'No'; else if (t === 'str' || raw === '') out[x] = raw; else if (t === 'd') out[x] = raw.slice(0, 10);
        else { const k = kinds[+c.getAttribute('s')] || '', v = +raw; if ((k === 'd' || k === 'my') && v > 59) { const dt = new Date(Date.UTC(1899, 11, 30 + base) + Math.floor(v) * 864e5); out[x] = k === 'my' ? dt.toLocaleDateString('en-GB', {month: 'short', year: 'numeric', timeZone: 'UTC'}) : dt.toISOString().slice(0, 10); } else out[x] = k === '%' ? +(v * 100).toPrecision(10) + '%' : String(+v.toPrecision(12)); } } }
    /* A merged cell keeps its value only in the corner, so copy it down for grouped row labels */
    all(d, 'mergeCell').forEach(m => { const [a, z] = m.getAttribute('ref').split(':'); if (!z) return; const x = colNo(a), x2 = colNo(z), y0 = a.replace(/\D/g, '') - 1, y2 = z.replace(/\D/g, '') - 1, v = rows[y0]?.[x]; if (v && x === x2) for (let i = y0 + 1; i <= Math.min(y2, 4999); i++) (rows[i] ||= [])[x] ??= v; });
    const w = Math.max(0, ...Array.from(rows, r => r ? r.length : 0)), full = Array.from({length: rows.length}, (_, i) => Array.from({length: w}, (_, j) => String(rows[i]?.[j] ?? '').trim())); if (full.some(r => r.some(Boolean))) sheets.push({name: s.getAttribute('name') || 'Sheet', rows: full});
  }
  return sheets;
};

/* ---------- making sense of a messy sheet ---------- */
const filled = r => r.filter(x => x !== '').length;
/* The header is the first mostly-text row that is as wide as the data and has numbers under it */
const findHeader = rows => {
  const top = rows.slice(0, 40), wide = Math.max(...top.map(filled)); let first = -1;
  for (let i = 0; i < Math.min(top.length, 25); i++) { const r = top[i], n = filled(r); if (n < 2 || n < wide * .6) continue; if (first < 0) first = i; const below = rows.slice(i + 1).find(x => filled(x) > 1); if (r.filter(x => x !== '' && num(x) == null).length >= n * .5 && below && below.some(x => num(x) != null)) return i; }
  return Math.max(first, 0);
};
const GRAND = /^\s*(grand\s+|sub-?\s?)?total\b/i;
const tidy = (rows, hr, dropTotals, MR, MC) => {
  const head = rows[hr] || [], raw = rows.slice(hr + 1), body = raw.filter(r => r.some(x => x !== '')), blank = raw.length - body.length, keep = head.map((h, j) => j).filter(j => body.some(r => r[j] !== '') ), tot = body.filter(r => r.some((x, j) => x !== '' && GRAND.test(x) && keep.indexOf(j) < 3)), use = dropTotals ? body.filter(r => !tot.includes(r)) : body, k = keep.slice(0, MC);
  return {cols: k.map((j, i) => head[j] || `Column ${i + 1}`), rows: use.slice(0, MR).map(r => k.map(j => r[j] ?? '')), blank, totals: tot.length, cut: Math.max(0, use.length - MR), cutCols: keep.length - k.length};
};
const kindOf = (rows, j) => { const v = rows.map(r => r[j]).filter(x => x !== '' && x != null); if (!v.length) return 'empty'; const n = v.filter(x => num(x) != null).length / v.length; return n >= .75 ? 'num' : 'text'; };
/* Match columns to a chart's needs by header name first, then by type. Returns null when it cannot fit. */
const autoMap = (id, cols, rows) => {
  const q = CHARTS[id], kind = cols.map((_, j) => kindOf(rows, j)), used = new Set(), map = {}; let score = 0; const free = (r, t) => cols.map((_, j) => j).filter(j => !used.has(j) && (t === 'any' ? kind[j] !== 'empty' : kind[j] === t) && (!r || r.test(cols[j])));
  const single = q.roles.filter(r => r.type !== 'multi'); single.forEach(r => { const j = r.type === 'text' ? free(r.re, 'text')[0] ?? free(r.re, 'any')[0] : free(r.re, 'num')[0]; if (j != null) { map[r.k] = j; used.add(j); score += r.type === 'text' ? 1 : 2; } });
  for (const r of single) if (map[r.k] == null) { const j = r.type === 'text' ? free(null, 'text')[0] ?? (r === single[0] ? free(null, 'any')[0] : null) : free(null, 'num')[0]; if (j == null) return null; map[r.k] = j; used.add(j); score -= .5; }
  const m = q.roles.find(r => r.type === 'multi'), rest = free(null, 'num'); if (m) { if (rest.length < (m.min || 1)) return null; map[m.k] = rest; score += .5; } else score -= rest.length * .5;
  const lab = rows.map(r => r[map.n]), tot = lab.some((x, i) => i && TOTAL.test(x)), dated = lab.filter(x => date(x) != null || /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|wk|week|day|q[1-4]|mon|tue|wed|thu|fri|sat|sun)\b/i.test(x)).length > rows.length / 2;
  if (id === 'financial-table') score += tot ? 3 : 0; if (id === 'profit-waterfall') score += (tot ? 1.5 : -1) + (rows.some(r => num(r[map.v]) < 0) ? 1.5 : 0); if (id === 'campaign-trend') score += dated ? (tot ? 0 : 1.5) : -4; if (id === 'retention-grid') score += rest.slice(1).every(j => /\d/.test(cols[j])) && rows.length > 2 && rows.at(-1)[rest.at(-1)] === '' ? 5 : -2;
  if (id === 'control-chart') score += rows.length >= 15 ? 1.5 : -2; if (id === 'expense-split' && dated) score -= 1; if (id === 'machine-oee') score += rest.length ? 0 : .1;
  return {map, score};
};
