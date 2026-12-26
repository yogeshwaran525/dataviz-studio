/* Every chart is a function of (data, progress). Progress runs 0 to 1, so the same code draws
   the still picture, the entrance animation and the hover demo. */
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => 1 - (1 - clamp(x)) ** 3;
const pop = x => { x = clamp(x); return x === 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };

const IND = {
  finance: {name: 'Finance', who: 'Profit, budgets and cash', l: ['#2456e6','#f0791a','#10a39a','#7a5bd0','#d9a400'], d: ['#6d92ff','#e57a2a','#17a89e','#9580e6','#c4950c']},
  manufacturing: {name: 'Manufacturing', who: 'Quality, machines and output', l: ['#ee6a12','#1f7fc0','#d9a400','#7a5bd0','#10a39a'], d: ['#ee752a','#3a96d8','#c4950c','#9580e6','#17a89e']},
  marketing: {name: 'Marketing', who: 'Campaigns, channels and customers', l: ['#cf1d7d','#e08a00','#1b98a8','#5a55d6','#5c9a2f'], d: ['#ea5ba5','#d98a10','#22a2b2','#8583f0','#6aa83c']}
};
const SURF = {
  light: {bg: '#ffffff', ink: '#0c2b22', sub: '#55685f', grid: '#dbe4df', soft: '#eef3f0', base: '#3b5566'},
  dark: {bg: '#103328', ink: '#f1f7f4', sub: '#a9c0b6', grid: '#2b5044', soft: '#1a4235', base: '#cfe0d8'}
};

/* ---------- numbers ---------- */
const nf = (v, loc, d) => v.toLocaleString(loc, {maximumFractionDigits: d});
const fmtN = (v, mode = 'full') => {
  const a = Math.abs(v), dp = a >= 100 ? 0 : a >= 10 ? 1 : 2;
  if (mode === 'short' && a >= 1e3) { const [k, s] = a >= 1e9 ? [1e9, 'B'] : a >= 1e6 ? [1e6, 'M'] : [1e3, 'K']; return nf(v / k, 'en-US', 1) + s; }
  if (mode === 'inshort' && a >= 1e3) { const [k, s] = a >= 1e7 ? [1e7, ' Cr'] : a >= 1e5 ? [1e5, ' L'] : [1e3, 'K']; return nf(v / k, 'en-IN', 1) + s; }
  return nf(v, mode[0] === 'i' ? 'en-IN' : 'en-US', dp);
};
const F = (c, v) => { if (v == null) return '–'; const s = fmtN(v, c.o.format).replace(/^-/, ''); return (v < 0 && s !== '0' ? '−' : '') + c.o.prefix + s + c.o.suffix; };
const pct = (v, d = 0) => nf(v * 100, 'en-US', d) + '%';
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;

/* ---------- marks ---------- */
const T = (c, x, y, t, {a = 'start', s = 13, w = 400, f = c.th.ink, o = 1} = {}) => t === '' || o <= 0 ? '' :
  `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" font-size="${s}" font-weight="${w}" fill="${f}"${o < 1 ? ` opacity="${r1(o)}"` : ''}>${esc(t)}</text>`;
const tip = (c, t) => c.bare || c.exp || c.t < 1 || !t ? '' : ` data-t="${esc(t)}"`;
const R = (c, x, y, w, h, f, {t = '', r = 0, o = 1, k = ''} = {}) => w <= 0 || h <= 0 || o <= 0 ? '' : `<rect${k ? ` class="${k}"` : ''} x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${f}"${r ? ` rx="${r}"` : ''}${o < 1 ? ` opacity="${r1(o)}"` : ''}${tip(c, t)}/>`;
const L = (x1, y1, x2, y2, f, w = 1, d = '', o = 1) => o <= 0 ? '' : `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${f}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}${o < 1 ? ` opacity="${r1(o)}"` : ''}/>`;
const P = (c, d, f, {t = '', o = 1, s = '', w = 2} = {}) => o <= 0 ? '' : `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}${o < 1 ? ` opacity="${r1(o)}"` : ''}${tip(c, t)}/>`;
const C = (c, x, y, r, f, {t = '', s = c.th.bg, w = 2, o = 1} = {}) => r <= 0 || o <= 0 ? '' : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${f}" stroke="${s}" stroke-width="${w}"${o < 1 ? ` opacity="${r1(o)}"` : ''}${tip(c, t)}/>`;
const poly = p => p.map((q, i) => (i ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1])).join('');
/* The first part of a line, cut at progress t */
const partial = (p, t) => { const k = t * (p.length - 1), i = Math.floor(k); if (i >= p.length - 1) return p; const a = p[i], b = p[i + 1], f = k - i; return [...p.slice(0, i + 1), [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]]; };
/* Column with a rounded far end */
const vbar = (c, x, w, y0, y1, f, o) => { const h = Math.abs(y1 - y0), r = Math.min(3, w / 2, h), s = y1 < y0 ? 1 : -1; return h < .2 ? '' : P(c, `M${r1(x)} ${r1(y0)}V${r1(y1 + s * r)}Q${r1(x)} ${r1(y1)} ${r1(x + r)} ${r1(y1)}H${r1(x + w - r)}Q${r1(x + w)} ${r1(y1)} ${r1(x + w)} ${r1(y1 + s * r)}V${r1(y0)}Z`, f, o); };
const tri = (c, x, y, up, f, o = 1) => P(c, up ? `M${r1(x)} ${r1(y)}l4.5 -8l4.5 8Z` : `M${r1(x)} ${r1(y - 8)}l4.5 8l4.5 -8Z`, f, {o});
const wrap = (t, max, s, w, lines = 2) => {
  const out = []; let cur = ''; const ws = String(t).split(' ');
  for (let i = 0; i < ws.length; i++) { const n = cur ? cur + ' ' + ws[i] : ws[i]; if (tw(n, s, w) <= max || !cur) cur = n; else { if (out.length === lines - 1) { cur = [cur, ...ws.slice(i)].join(' '); break; } out.push(cur); cur = ws[i]; } }
  out.push(cur); return out.map(l => fit(l, max, s, w));
};
/* Labels under columns: two lines when they fit, otherwise every second or third one */
const xLabels = (c, cats, X, band, y) => {
  const s = c.bare ? 11.5 : 13, one = Math.max(...cats.map(t => tw(t, s))) + 8 <= band, word = Math.max(...cats.flatMap(t => t.split(' ')).map(t => tw(t, s))) + 4 <= band;
  const step = one || word || cats.length <= 6 ? 1 : Math.max(2, Math.ceil((Math.max(...cats.map(t => tw(t, s))) + 10) / band));
  cats.forEach((t, i) => { if (i % step) return; (one || step > 1 ? [fit(t, step > 1 ? band * step - 8 : band - 2, s)] : wrap(t, band - 4, s, 400)).forEach((l, k) => { const h = tw(l, s) / 2 + 1; c.s += T(c, step > 1 ? Math.max(h, Math.min(c.W - h, X(i))) : X(i), y + 12 + k * (s + 2), l, {a: 'middle', s, f: c.th.sub}); }); });
};
const yTicks = (c, b, tk, Y, f) => tk.forEach(t => { c.s += L(b.x, Y(t), b.x + b.w, Y(t), t === 0 ? c.th.sub : c.th.grid) + T(c, b.x - 8, Y(t) + 4, f(t), {a: 'end', s: c.bare ? 11 : 12, f: c.th.sub}); });
const tickW = (c, tk, f) => Math.max(...tk.map(t => tw(f(t), c.bare ? 11 : 12))) + 10;

/* Title, main finding, legend. Returns the room left for the plot. */
const frame = (c, say, leg = []) => {
  if (c.o.hideL) leg = [];  c.say = say; const p = c.bare ? 2 : c.W < 560 ? 18 : 34; let y = p;
  if (!c.bare) {
    if (c.o.title) wrap(c.o.title, c.W - 2 * p, 25, 700).forEach(l => { y += 25; c.s += T(c, p, y, l, {s: 25, w: 700}); y += 4; });
    const sub = c.o.find ? say : c.o.sub;
    if (sub) { y += 6; wrap(sub, c.W - 2 * p, 16, 400, 3).forEach(l => { y += 16; c.s += T(c, p, y, l, {s: 16, f: c.th.sub}); y += 5; }); }
    y += 10;
  }
  if (leg.length) {
    let x = p; y += 11; const s = c.bare ? 11.5 : 13;
    leg.forEach(([n, f, k]) => { n = fit(n, 170, s); const w = tw(n, s) + 34; if (x > p && x + w - 18 > c.W - p) { x = p; y += 19; } c.s += (k === 'line' ? L(x, y - 4, x + 12, y - 4, f, 3) : R(c, x, y - 10, 11, 11, f, {r: 2})) + T(c, x + 16, y, n, {s, f: c.th.sub}); x += w; });
    y += c.bare ? 10 : 18;
  }
  return {x: p, y, w: c.W - 2 * p, h: c.H - y - p};
};
const grow = (c, px) => { if (!c.bare) c.H = Math.max(c.H, px); };
const maxBy = (a, f) => a.reduce((x, y) => f(y) > f(x) ? y : x);
/* Small categories fold into one so colours and labels stay readable */
const fold = (d, n, name = 'Everything else') => { const s = [...d].sort((a, b) => b.v - a.v); return s.length <= n ? s : [...s.slice(0, n - 1), {n: name, v: sum(s.slice(n - 1).map(x => x.v)), rest: s.length - n + 1}]; };

/* ---------- tables ---------- */
/* cols: {h, f(row,i), num, bold, bar(row) 0..1, drop: order in which to leave out on narrow screens} */
const drawTable = (c, b, cols, rows, isTot = () => false) => {
  let s = c.bare ? 12 : 14.5, pad = c.bare ? 7 : 12; const cw = k => Math.max(tw(k.h, s, 700), ...rows.map((r, i) => tw(k.f(r, i), s, k.bold || isTot(r) ? 700 : 400))) + pad * 2 + (k.bar ? (c.bare ? 34 : 70) : 0);
  let ks = [...cols], ws = ks.map(cw); while (sum(ws) > b.w && ks.some(k => k.drop)) { const m = Math.max(...ks.map(k => k.drop || 0)); ks = ks.filter(k => k.drop !== m); ws = ks.map(cw); }
  if (sum(ws) > b.w) { pad = 6; ws = ks.map(cw); } if (sum(ws) > b.w && !c.bare) { s = 13; ws = ks.map(cw); } if (sum(ws) > b.w) { ks = ks.map(k => ({...k, bar: null})); ws = ks.map(cw); }
  const over = sum(ws) - b.w; if (over > 0) ws[0] = Math.max(ws[0] - over, 70); const f = b.w / sum(ws); ws = ws.map(w => w * f);
  const X = ws.map((_, i) => b.x + sum(ws.slice(0, i))), hh = c.bare ? 26 : 36, max = c.bare ? Math.max(1, Math.floor((b.h - hh) / 25)) : rows.length, rs = rows.slice(0, max), rh = Math.min((b.h - hh) / rs.length, c.bare ? 34 : 50);
  ks.forEach((k, j) => { c.s += T(c, k.num ? X[j] + ws[j] - pad : X[j] + (j ? pad : 2), b.y + hh - 11, fit(k.h, ws[j] - pad * 1.4, s, 700), {a: k.num ? 'end' : 'start', s, w: 700, f: c.th.sub}); });
  c.s += L(b.x, b.y + hh, b.x + b.w * c.q(0, .4), b.y + hh, c.th.ink, 2);
  rs.forEach((r, i) => {
    const p = c.p(i, rs.length, .5), y = b.y + hh + rh * i, tot = isTot(r), dx = (1 - p) * 12, my = y + rh / 2 + s * .35;
    if (tot) c.s += R(c, b.x, y + 1, b.w * p, rh - 1, c.tint(.13));
    ks.forEach((k, j) => {
      const right = X[j] + ws[j] - pad, t = k.f(r, i), bold = tot || k.bold;
      if (k.bar && !tot) { const v = k.bar(r), bw = ws[j] - pad * 2 - Math.max(...rs.map((q, z) => tw(k.f(q, z), s, k.bold ? 700 : 400))) - 8; c.s += R(c, X[j] + pad, y + rh / 2 - 5, bw, 10, c.th.soft, {r: 2, o: p}) + R(c, X[j] + pad, y + rh / 2 - 5, bw * clamp(v) * p, 10, k.hot && k.hot(r) ? c.main : c.tint(.45), {r: 2}); }
      c.s += T(c, (k.num ? right : X[j] + (j ? pad : tot ? 8 : 2)) + dx, my, fit(t, ws[j] - pad * 1.2 - (k.bar ? 30 : 0), s, bold ? 700 : 400), {a: k.num ? 'end' : 'start', s, w: bold ? 700 : 400, o: p});
    });
    if (i < rs.length - 1) c.s += L(b.x, y + rh, b.x + b.w * p, y + rh, tot ? c.th.sub : c.th.grid);
  });
  c.s += R(c, b.x, b.y + hh + rh * rs.length, b.w * c.q(.5, 1), 2, c.th.ink);
};

/* ---------- the 15 charts ---------- */
const TOTAL = /^(sub-?\s?)?total\b|^(gross|operating|net)\s+(profit|income|loss|margin|earnings)\b|^ebitd?a?\b|^profit (before|after) tax|^(pbt|pat)\b/i;
const g = 2;
const CHARTS = {
  'profit-waterfall': {ind: 'finance', n: 'Profit and loss waterfall', use: 'Shows how income turns into profit, one cost at a time.',
    when: ['Explaining a monthly or yearly result', 'Finding which cost eats the most profit'], avoid: 'comparing many months. Use the financial table for that.',
    roles: [{k: 'n', name: 'Line item', type: 'text', re: /item|line|account|particular|head|description/i}, {k: 'v', name: 'Amount', type: 'num', re: /amount|value|total|₹|rs/i}],
    sample: ['How this year’s sales became profit', '₹', ' L', 'Item|Amount\nSales|240\nMaterials|-92\nWages|-38\nGross profit|110\nMarketing|-21\nRent and power|-17\nOther income|6\nNet profit|78'],
    hint: 'Costs should be negative. Rows named Gross profit, Net profit or Total are drawn as full columns.',
    f: c => {
      let run = 0; const D = c.rows.map((r, i) => { const v = r.v, tot = i > 0 && TOTAL.test(r.n.trim()); if (tot) { if (Math.abs(run - v) > Math.max(1, Math.abs(v)) * .01) c.notes.push(`${r.n} is ${F(c, v)} in your data, but the rows above it add up to ${F(c, run)}. The chart uses the added-up number.`); return {n: r.n, a: 0, z: run, v: run, tot}; } const a = run; run += v; return {n: r.n, a, z: run, v, tot: !i}; });
      if (!D.at(-1).tot || D.length === 1) D.push({n: 'Net', a: 0, z: run, v: run, tot: true});
      const costs = D.filter(d => !d.tot && d.v < 0), worst = costs.length ? costs.reduce((a, b) => b.v < a.v ? b : a) : null, s0 = D[0].v;
      const b = frame(c, (s0 > 0 ? `${pct(run / s0)} of ${D[0].n.toLowerCase()} is left at the end.` : `The result is ${F(c, run)}.`) + (worst ? ` ${worst.n} is the largest cost at ${F(c, -worst.v)}.` : ''), [['Total', c.th.base], ['Adds', c.main], ['Takes away', c.alt]]);
      const h = b.h - 34, lo = Math.min(0, ...D.map(d => d.z)), hi = Math.max(0, ...D.map(d => d.z)), top = b.y + 18, H = h - 18 - (lo < 0 ? 16 : 0), Y = v => top + (hi - v) / (hi - lo || 1) * H, bw = b.w / D.length, w = Math.min(bw * .72, 84);
      const wide = f => Math.max(...D.map(d => tw(f(d), 10, 700))), full = d => (d.tot || d.v <= 0 ? '' : '+') + F(c, d.v), plain = d => (d.v < 0 ? '−' : d.tot ? '' : '+') + fmtN(Math.abs(d.v), c.o.format), label = wide(full) < bw - 3 ? full : plain, ls = Math.min(c.bare ? 11.5 : 14, 10 * (bw - 3) / wide(label));
      c.s += L(b.x, Y(0), b.x + b.w, Y(0), c.th.sub);
      D.forEach((d, i) => {
        const p = c.p(i, D.length, .35), x = b.x + bw * (i + .5), z = d.a + (d.z - d.a) * p, t = full(d);
        if (p <= 0) return;
        c.s += vbar(c, x - w / 2, w, Y(d.a), Y(z), d.tot ? c.th.base : d.v < 0 ? c.alt : c.main, {t: `${d.n}\n${t}${d.tot ? '' : `\nRunning total: ${F(c, d.z)}`}`});
        if (i < D.length - 1) c.s += L(x + w / 2, Y(d.z), x + w / 2 + (bw - w) * c.p(i, D.length, .5), Y(d.z), c.th.sub, 1.2);
        if (ls >= 9) c.s += T(c, x, d.z < d.a && d.z < 0 ? Y(d.z) + 15 : Y(Math.max(d.a, z)) - 6, label(d), {a: 'middle', s: r1(ls), w: 700, o: p});
      });
      xLabels(c, D.map(d => d.n), i => b.x + bw * (i + .5), bw, b.y + h + 2);
    }},
  'budget-actual': {ind: 'finance', n: 'Budget vs actual', use: 'Compares what you planned with what really happened.',
    when: ['Monthly spending reviews', 'Checking sales against a target'], avoid: 'showing change over time.',
    roles: [{k: 'n', name: 'Department or item', type: 'text', re: /dep|item|categor|head|team|cost/i}, {k: 'b', name: 'Budget', type: 'num', re: /budget|plan|target|forecast/i}, {k: 'v', name: 'Actual', type: 'num', re: /actual|spent|real/i}],
    sample: ['Spending against budget, April to June', '₹', ' L', 'Department|Budget|Actual\nSalaries|64|62.5\nMarketing|28|33.4\nTravel|12|8.7\nSoftware|15|16.8\nOffice|18|17.2'],
    opts: [{k: 'up', name: 'Going over is good (sales, output)', type: 'check'}],
    f: c => {
      const D = c.rows.map(r => ({...r, d: r.v - r.b, p: r.b ? (r.v - r.b) / Math.abs(r.b) : 0})), bad = d => c.o.x.up ? d.d < 0 : d.d > 0, B = D.filter(bad), w = B.length ? maxBy(B, d => Math.abs(d.d)) : null, tot = sum(D.map(d => d.d)); grow(c, D.length * 40 + 190);
      const word = c.o.x.up ? 'below' : 'over', b = frame(c, w ? `${w.n} is ${F(c, Math.abs(w.d))} ${word} budget, the biggest gap. In total you are ${F(c, Math.abs(tot))} ${tot > 0 ? 'over' : 'under'}.` : `Every line is within budget. In total you are ${F(c, Math.abs(tot))} ${tot > 0 ? 'over' : 'under'}.`, [['Budget', c.th.grid], [c.o.x.up ? 'On or above budget' : 'Within budget', c.main], [c.o.x.up ? 'Below budget' : 'Over budget', c.alt]]);
      const s = c.bare ? 12 : 15, lab = Math.min(Math.max(...D.map(d => tw(d.n, s, 700))), b.w * .3) + 12, rt = Math.max(...D.map(d => tw(pct(Math.abs(d.p)), s, 700))) + 22, vw = Math.max(...D.map(d => tw(F(c, d.v), s))) + 10, mx = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9), W = b.w - lab - rt - vw, rh = b.h / D.length, X = v => Math.max(0, v) / mx * W, bh = Math.min(rh * .66, 34);
      D.forEach((d, i) => {
        const p = c.p(i, D.length, .5), q = c.q(.25 + i / D.length * .35, .65 + i / D.length * .35), y = b.y + rh * (i + .5), f = bad(d) ? c.alt : c.main, x = b.x + lab, tt = `${d.n}\nBudget: ${F(c, d.b)}\nActual: ${F(c, d.v)}\nDifference: ${F(c, d.d)}`;
        c.s += T(c, b.x, y + 5, fit(d.n, lab - 10, s, 700), {s, w: 700}) + R(c, x, y - bh / 2, X(d.b) * p, bh, c.th.grid, {r: 2, t: tt}) + R(c, x, y - bh * .24, X(d.v) * q, bh * .48, f, {r: 2, t: tt}) + L(x + X(d.b) * p, y - bh / 2 - 3, x + X(d.b) * p, y + bh / 2 + 3, c.th.ink, 2.5, '', p);
        c.s += T(c, x + Math.max(X(d.b), X(d.v)) + 8, y + 5, F(c, d.v), {s, o: q});
        c.s += (Math.abs(d.p) >= .005 ? tri(c, b.x + b.w - rt + 8, y + 4.5, d.d > 0, f, q) : '') + T(c, b.x + b.w, y + 5, pct(Math.abs(d.p)), {a: 'end', s, w: 700, o: q});
      });
    }},
  'cash-flow': {ind: 'finance', n: 'Cash flow', use: 'Shows money coming in, going out, and what is left in the bank.',
    when: ['Planning for a tight month', 'Showing lenders or partners your cash position'], avoid: 'explaining profit. Cash and profit are not the same.',
    roles: [{k: 'n', name: 'Month or week', type: 'text', re: /month|week|date|period|quarter/i}, {k: 'a', name: 'Money in', type: 'num', re: /\bin\b|inflow|receipt|received|income|credit/i}, {k: 'z', name: 'Money out', type: 'num', re: /\bout\b|outflow|payment|paid|expense|debit/i}],
    sample: ['Cash in and out of the bank', '₹', ' L', 'Month|Money in|Money out\nApr|42|36\nMay|38|45\nJun|35|47\nJul|51|40\nAug|58|43\nSep|62|44'], opts: [{k: 'open', name: 'Opening balance', type: 'num', d: '22'}],
    f: c => {
      let r = num(c.o.x.open) || 0; const D = c.rows.map(d => ({n: d.n, a: Math.abs(d.a), z: Math.abs(d.z), r: r += Math.abs(d.a) - Math.abs(d.z)})), low = D.reduce((a, b) => b.r < a.r ? b : a), neg = D.filter(d => d.z > d.a).length;
      const b = frame(c, `The balance is lowest in ${low.n}, at ${F(c, low.r)}. More money went out than came in during ${neg} of ${plural(D.length, 'period')}.`, [['Money in', c.main], ['Money out', c.alt], ['Bank balance', c.th.ink, 'line']]);
      const tk = nice(Math.min(...D.map(d => Math.min(-d.z, d.r))), Math.max(...D.map(d => Math.max(d.a, d.r))), 5), tl = tickW(c, tk, v => F(c, v)), q = {x: b.x + tl, y: b.y + 6, w: b.w - tl, h: b.h - 28}, Y = v => q.y + (tk.at(-1) - v) / (tk.at(-1) - tk[0]) * q.h, bw = q.w / D.length, w = Math.min(bw * .5, 46), X = i => q.x + bw * (i + .5);
      yTicks(c, q, tk, Y, v => F(c, v));
      D.forEach((d, i) => { const p = c.p(i, D.length, .5), t = `${d.n}\nIn: ${F(c, d.a)}\nOut: ${F(c, d.z)}\nBalance: ${F(c, d.r)}`; c.s += vbar(c, X(i) - w / 2, w, Y(0) - 1, Y(d.a * p), c.main, {t}) + vbar(c, X(i) - w / 2, w, Y(0) + 1, Y(-d.z * p), c.alt, {t}); });
      const pts = D.map((d, i) => [X(i), Y(d.r)]), k = c.q(.35, 1); if (k > 0) { c.s += P(c, poly(partial(pts, k)), 'none', {s: c.th.bg, w: 6}) + P(c, poly(partial(pts, k)), 'none', {s: c.th.ink, w: 2.5}); pts.forEach((p, i) => { if (D.length <= 24 && k * (pts.length - 1) >= i - .01) c.s += C(c, ...p, D[i] === low ? 6.5 : 4, c.th.ink, {t: `${D[i].n}\nBalance: ${F(c, D[i].r)}`}); }); const i = D.indexOf(low), o = c.q(.85, 1), t = `Lowest ${F(c, low.r)}`, hw = tw(t, 12, 700) / 2 + 7, lx = Math.max(q.x + hw, Math.min(q.x + q.w - hw, X(i))), near = D.flatMap((d, j) => Math.abs(X(j) - lx) < hw + w / 2 + 2 ? [Y(d.a), Y(d.r)] : []), ty = Math.max(b.y + 16, Math.min(...near) - 12); c.s += L(X(i), Y(low.r) - 8, X(i), ty + 5, c.th.ink, 1.5, '', o) + R(c, lx - hw, ty - 14, hw * 2, 20, c.th.ink, {r: 3, o}) + T(c, lx, ty, t, {a: 'middle', s: 12, w: 700, f: c.th.bg, o}); }
      xLabels(c, D.map(d => d.n), X, bw, q.y + q.h + 4);
    }},
  'expense-split': {ind: 'finance', n: 'Expense split', use: 'Turns spending into 100 squares, so one square is 1% of the total.',
    when: ['Showing where each ₹100 goes', 'Talks where people should remember one share'], avoid: 'more than six groups. The small ones are joined.',
    roles: [{k: 'n', name: 'Expense', type: 'text', re: /expense|categor|item|head|type/i}, {k: 'v', name: 'Amount', type: 'num', re: /amount|value|cost|spen/i}],
    sample: ['Where every ₹100 of spending goes', '₹', ' L', 'Expense|Amount\nSalaries|62.5\nMaterials|41\nMarketing|33.4\nRent and power|17.2\nSoftware|9.8\nTravel|8.7'], pos: 1,
    f: c => {
      const D = fold(c.rows.filter(d => d.v > 0), 6), all = sum(D.map(d => d.v)), raw = D.map(d => d.v / all * 100), n = raw.map(Math.floor); raw.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - sum(n)).forEach(([, i]) => n[i]++);
      const b = frame(c, `${D[0].n} takes ${pct(D[0].v / all)} of the total. The top two together take ${pct(sum(D.slice(0, 2).map(d => d.v)) / all)}.`), col = i => D[i].rest ? c.th.sub : i < 5 ? c.pal[i] : c.th.base;
      const tall = c.bare ? b.w < b.h * 1.2 : b.w < 460, S = Math.min(tall ? b.w : b.w * .5, tall ? b.h * .56 : b.h), cs = S / 10, gp = c.bare ? 2 : 4, cells = n.flatMap((k, i) => Array(k).fill(i));
      cells.forEach((i, k) => { const p = pop((c.t * 1.55 - k / 100) / .4); if (p <= 0) return; const z = (cs - gp) * p, x = b.x + (k % 10 + .5) * cs - z / 2, y = b.y + (Math.floor(k / 10) + .5) * cs - z / 2; c.s += R(c, x, y, z, z, col(i), {r: c.bare ? 2 : 4, t: `${D[i].n}\n${F(c, D[i].v)} (${pct(D[i].v / all, 1)})`}); });
      const lx = tall ? b.x : b.x + S + (c.bare ? 16 : 40), lw = b.x + b.w - lx, ly = tall ? b.y + S + 14 : b.y, lh = (tall ? b.h - S - 14 : S) / D.length, s = c.bare ? 12 : 16;
      D.forEach((d, i) => { const p = c.p(i, D.length, .5), y = ly + lh * (i + .5), big = Math.min(c.bare ? 15 : 24, lh * .9), v = pct(d.v / all); c.s += R(c, lx, y - 7, 13, 13, col(i), {r: 2, o: p}) + T(c, lx + 21, y + 5, fit(d.n, lw - 29 - tw(v, big, 700) - (lw > 300 ? tw(F(c, d.v), s) + 22 : 0), s), {s, o: p}) + T(c, lx + lw, y + big * .36, v, {a: 'end', s: big, w: 700, o: p}); if (lw > 300) c.s += T(c, lx + lw - tw('100%', big, 700) - 8, y + 5, F(c, d.v), {a: 'end', s, f: c.th.sub, o: p}); });
    }},
  'financial-table': {ind: 'finance', table: 1, n: 'Financial table', use: 'A clean statement with totals picked out and change worked out for you.',
    when: ['Board packs and month-end reports', 'When people need the exact numbers'], avoid: 'a quick talk. Pick one chart for the main point.',
    roles: [{k: 'n', name: 'Line item', type: 'text', re: /item|line|account|particular|head/i}, {k: 'm', name: 'Number columns', type: 'multi', re: /./}],
    sample: ['Profit and loss, last three years', '', '', '₹ lakh|2024|2025|2026\nSales|186|212|240\nMaterials|-78|-85|-92\nWages|-31|-35|-38\nGross profit|77|92|110\nMarketing|-14|-17|-21\nRent and power|-15|-16|-17\nNet profit|48|59|72'],
    f: c => {
      const m = c.multi, n = m.length, A = v => v == null ? '–' : v < 0 ? `(${F(c, -v)})` : F(c, v), ch = r => { const a = r.m[n - 2], z = r.m[n - 1]; return a == null || z == null || !a ? null : (z - a) / Math.abs(a); }, isT = r => TOTAL.test(r.n.trim()), big = c.rows.filter(isT).at(-1) || c.rows[0], q = n > 1 ? ch(big) : null; grow(c, c.rows.length * 34 + 170);
      const b = frame(c, q == null ? `${big.n} is ${A(big.m[n - 1])}.` : `${big.n} went ${q >= 0 ? 'up' : 'down'} ${pct(Math.abs(q))} from ${m[n - 2]} to ${m[n - 1]}, to ${A(big.m[n - 1])}.`);
      const cols = [{h: c.head('n'), f: r => r.n}, ...m.map((h, j) => ({h, num: 1, f: r => A(r.m[j]), drop: j < n - 2 ? n - j : 0}))]; if (n > 1) cols.push({h: 'Change', num: 1, bold: 1, f: r => { const v = ch(r); return v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + pct(Math.abs(v)); }});
      drawTable(c, b, cols, c.rows, isT);
    }},
  'defect-pareto': {ind: 'manufacturing', n: 'Defect Pareto', use: 'Ranks causes so you fix the few that make most of the trouble.',
    when: ['Choosing what to fix first', 'Quality reviews and 8D reports'], avoid: 'causes that all happen about equally often.',
    roles: [{k: 'n', name: 'Defect or cause', type: 'text', re: /defect|cause|reason|type|fault|issue/i}, {k: 'v', name: 'Count', type: 'num', re: /count|qty|quantity|number|pcs|nos|defects/i}],
    sample: ['Reject causes on the casting line', '', '', 'Defect|Count\nPorosity|152\nCold shut|96\nSand inclusion|41\nMisrun|27\nShrinkage|22\nCrack|14\nFlash|9'], pos: 1,
    f: c => {
      const m = {}; c.rows.forEach(r => { m[r.n] = (m[r.n] || 0) + Math.max(0, r.v); }); let s0 = 0; const src = Object.entries(m).map(([n, v]) => ({n, v})).filter(d => d.v > 0), D = fold(src, 10), all = sum(D.map(d => d.v)); D.forEach(d => { d.few = s0 < all * .8 - 1e-9 && !d.rest; d.c = s0 += d.v; });
      const few = D.filter(d => d.few), b = frame(c, `${few.length} of ${plural(src.length, 'cause')} make ${pct(sum(few.map(d => d.v)) / all)} of all defects. Start with ${D[0].n.toLowerCase()}.`, [['Fix first', c.main], ['The rest', c.tint(.3, c.th.base)], ['Running share', c.th.ink, 'line']]);
      const q = {x: b.x, y: b.y + 8, w: b.w - 38, h: b.h - 42}, Y = v => q.y + q.h - v / all * q.h, bw = q.w / D.length, X = i => q.x + bw * (i + .5), w = Math.min(bw - (c.bare ? 4 : 8), 92);
      [0, .5, 1].forEach(t => { c.s += L(q.x, Y(t * all), q.x + q.w, Y(t * all), t ? c.th.grid : c.th.sub) + T(c, q.x + q.w + 7, Y(t * all) + 4, pct(t), {s: 12, f: c.th.sub}); });
      D.forEach((d, i) => { const p = c.p(i, D.length, .45), t = F(c, d.v); c.s += vbar(c, X(i) - w / 2, w, Y(0), Y(d.v * p), d.few ? c.main : c.tint(.3, c.th.base), {t: `${d.n}\n${t} (${pct(d.v / all, 1)})\nRunning share: ${pct(d.c / all)}`}); if (Y(d.v) - Y(d.c) > 26 || i === 0) c.s += i === 0 ? T(c, X(i), Y(0) - 9, t, {a: 'middle', s: c.bare ? 12 : 15, w: 700, f: on(c.main), o: p}) : T(c, X(i), Y(d.v * p) - 6, t, {a: 'middle', s: c.bare ? 12 : 15, w: 700, o: p}); });
      c.s += L(q.x, Y(all * .8), q.x + q.w * c.q(.3, .7), Y(all * .8), c.th.sub, 1.5, '6 4') + T(c, q.x + q.w + 7, Y(all * .8) + 4, '80%', {s: 12, w: 700, o: c.q(.6, .8)});
      const pts = D.map((d, i) => [X(i), Y(d.c)]), k = c.q(.35, 1); if (k > 0) { c.s += P(c, poly(partial(pts, k)), 'none', {s: c.th.ink, w: 2.5}); pts.forEach((p, i) => { if (k * (pts.length - 1) >= i - .01) c.s += C(c, ...p, 4.5, c.th.ink, {t: `${D[i].n}\nRunning share: ${pct(D[i].c / all)}`}); }); }
      xLabels(c, D.map(d => d.n), X, bw, q.y + q.h + 4);
    }},
  'control-chart': {ind: 'manufacturing', n: 'Control chart', use: 'Tells you if a process is steady or if something has changed.',
    when: ['Checking a shaft diameter, weight or temperature', 'Deciding when to stop and adjust a machine'], avoid: 'fewer than about 15 readings. The limits will not be reliable.',
    roles: [{k: 'n', name: 'Sample or time', type: 'text', re: /sample|time|date|no\b|part|piece|batch|lot/i}, {k: 'v', name: 'Measurement', type: 'num', re: /meas|reading|value|dia|weight|temp|length|mm/i}],
    sample: ['Shaft diameter, one reading per batch', '', ' mm', 'Batch|Diameter\n1|25.02\n2|24.99\n3|25.01\n4|25.03\n5|24.98\n6|25.00\n7|25.01\n8|24.97\n9|25.02\n10|25.00\n11|24.99\n12|25.02\n13|25.12\n14|25.01\n15|24.98\n16|25.00\n17|25.03\n18|24.99\n19|25.01\n20|24.96'],
    opts: [{k: 'lsl', name: 'Lower drawing limit', type: 'num', d: ''}, {k: 'usl', name: 'Upper drawing limit', type: 'num', d: ''}], hint: 'Limits use the individuals and moving range method: average ± 2.66 × average moving range.',
    f: c => {
      const V = c.rows.map(r => r.v), n = V.length, m = sum(V) / n, mr = n > 1 ? sum(V.slice(1).map((v, i) => Math.abs(v - V[i]))) / (n - 1) : 0, U = m + 2.66 * mr, D = m - 2.66 * mr, out = V.map(v => mr > 0 && (v > U || v < D)), shift = V.map(() => false); let k = 0, side = 0; V.forEach((v, i) => { const s = Math.sign(v - m); k = s && s === side ? k + 1 : s ? 1 : 0; side = s; if (k >= 8) for (let j = i - k + 1; j <= i; j++) shift[j] = true; });
      const no = c.rows.filter((_, i) => out[i]).map(r => r.n), dig = Math.max(...V.map(v => (String(v).split('.')[1] || '').length)), tight = (c.W < 560 && !c.bare) || c.W < 330, G = (v, x = 0) => c.o.prefix + v.toFixed(Math.min(4, dig + x)) + (tight && x ? '' : c.o.suffix), sp = ['lsl', 'usl'].map(q => num(c.o.x[q])), bad = V.filter(v => (sp[0] != null && v < sp[0]) || (sp[1] != null && v > sp[1])).length; if (n < 15) c.notes.push(`Only ${plural(n, 'reading')} so far. Use 15 or more before you trust the limits.`);
      const b = frame(c, (no.length ? `Not steady: ${no.length > 3 ? `${no.length} readings are` : `${c.head('n').toLowerCase()} ${no.join(', ')} ${no.length > 1 ? 'are' : 'is'}`} outside the control limits. Look for what changed.` : shift.some(Boolean) ? 'Something has shifted: 8 or more readings in a row sit on one side of the average.' : 'The process looks steady. All readings are inside the control limits.') + (bad ? ` ${plural(bad, 'reading')} outside the drawing limits.` : ''));
      const all = [...V, U, D, ...sp.filter(v => v != null)], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo || 1) * .1, room = no.length ? 24 : 0, s = c.bare ? 11 : 13, rt = Math.max(tw('Average ' + G(m, 1), s, 700), tw('Upper ' + G(U, 1), s, 700)) + 12, q = {x: b.x + 4, y: b.y + (out.some((x, i) => x && V[i] > m) ? room : 0), w: b.w - rt - 8, h: b.h - 24 - (out.some((x, i) => x && V[i] > m) ? room : 0) - (out.some((x, i) => x && V[i] < m) ? room : 0)}, Y = v => q.y + (hi + pad - v) / (hi - lo + 2 * pad || 1) * q.h, X = i => q.x + (n > 1 ? i / (n - 1) : .5) * q.w, o = c.q(0, .35);
      c.s += R(c, q.x, Y(U), q.w * o, Y(D) - Y(U), c.tint(.1, c.th.base));
      [['Upper ' + G(U, 1), U], ['Average ' + G(m, 1), m], ['Lower ' + G(D, 1), D]].forEach(([t, v], i) => { c.s += L(q.x, Y(v), q.x + q.w * o, Y(v), c.th.sub, 1.5, i === 1 ? '' : '6 4') + T(c, q.x + q.w + 9, Y(v) + 4, t, {s, w: i === 1 ? 700 : 400, f: c.th.sub, o}); });
      sp.forEach((v, i) => { if (v != null) c.s += L(q.x, Y(v), q.x + q.w, Y(v), c.alt, 2) + T(c, q.x + 6, Y(v) + (i ? -6 : 15), `${i ? 'Upper' : 'Lower'} drawing limit ${G(v)}`, {s: 12, w: 700}); });
      const pts = V.map((v, i) => [X(i), Y(v)]), z = clamp((c.t - .2) / .75); if (z > 0) { c.s += P(c, poly(partial(pts, z)), 'none', {s: c.th.base, w: 2}); pts.forEach((p, i) => { if (z * (n - 1) < i - .01 && n > 1) return; const a = pop((z * (n - 1) - i + 1) / 2), t = `${c.head('n')} ${c.rows[i].n}\n${G(V[i])}${out[i] ? '\nOutside the control limits' : shift[i] ? '\nPart of a one-sided run' : ''}`; if (out[i]) c.s += C(c, ...p, 13 * a, 'none', {s: c.main, w: 2.5}) + C(c, ...p, 6.5 * a, c.main, {t}) + T(c, p[0], p[1] + (V[i] > m ? -19 : 28), G(V[i]), {a: 'middle', s: s + 1, w: 700, o: c.q(.8, 1)}); else c.s += C(c, ...p, n > 60 ? 2.5 : c.bare ? 4 : 5, shift[i] ? c.main : c.th.base, {t}); }); }
      const names = c.rows.map(r => r.n), st = Math.ceil((Math.max(...names.map(t => tw(t, 12))) + 12) / (q.w / Math.max(1, n - 1))); names.forEach((t, i) => { if (i % st === 0) c.s += T(c, X(i), b.y + b.h - 4, t, {a: 'middle', s: 12, f: c.th.sub}); });
    }},
  'machine-oee': {ind: 'manufacturing', n: 'Machine efficiency (OEE)', use: 'Scores each machine from running time, speed and good parts.',
    when: ['Daily production meetings', 'Finding which machine to improve and why'], avoid: 'one machine over many days. A line would show that better.',
    roles: [{k: 'n', name: 'Machine', type: 'text', re: /machine|line|cell|asset|equip/i}, {k: 'a', name: 'Availability %', type: 'num', re: /avail|uptime/i}, {k: 'p', name: 'Performance %', type: 'num', re: /perf|speed/i}, {k: 'q', name: 'Quality %', type: 'num', re: /qual|yield|good/i}],
    sample: ['How well the machines ran this week', '', '%', 'Machine|Availability|Performance|Quality\nCNC lathe|91|95|99\nPress|78|88|97\nGrinder|86|71|98'], hint: 'OEE = availability × performance × quality. The mark at 85% is a common world-class target.',
    f: c => {
      const all = c.rows.flatMap(r => [r.a, r.p, r.q]), k = Math.max(...all) <= 1.5 ? 1 : 100, D = c.rows.slice(0, 9).map(r => { const v = [r.a / k, r.p / k, r.q / k]; return {n: r.n, v, o: v[0] * v[1] * v[2]}; }), names = ['Availability', 'Performance', 'Quality']; if (c.rows.length > 9) c.notes.push('This chart shows the first 9 machines.');
      const low = D.reduce((a, b) => b.o < a.o ? b : a), wk = low.v.indexOf(Math.min(...low.v)), slim = !c.bare && c.W < 560, per = Math.min(3, D.length), rows = Math.ceil(D.length / per); grow(c, rows * (slim ? 190 : 270) + 130);
      const b = frame(c, `${low.n} scores lowest at ${pct(low.o)}. ${names[wk]} is holding it back at ${pct(low.v[wk])}.`, [['Good score, 85%', c.th.ink, 'line']]), cw = b.w / per, ch = b.h / rows;
      D.forEach((d, i) => {
        const x = b.x + (i % per + .5) * cw, y0 = b.y + Math.floor(i / per) * ch, bars = c.bare || slim ? 60 : 84, r = Math.min(cw * .4, (ch - bars - 26) / 1.55, 130), cy = y0 + r + 6 + Math.max(0, (ch - bars - 26 - r * 1.55) / 2.4), A = 2.1, p = c.p(i, D.length, .7), z = -A + 2 * A * clamp(d.o) * p, f = d === low ? c.main : c.th.base, th = r * .24; if (r < 8) return;
        c.s += P(c, arc(x, cy, r1(r - th), r1(r), -A, A), c.th.soft) + (p > .01 ? P(c, arc(x, cy, r1(r - th), r1(r), -A, z), f, {t: `${d.n}\nOEE: ${pct(d.o, 1)}${names.map((n, j) => `\n${n}: ${pct(d.v[j], 1)}`).join('')}`}) : '');
        const ta = -A + 2 * A * .85; c.s += L(x + (r - th - 3) * Math.sin(ta), cy - (r - th - 3) * Math.cos(ta), x + (r + 5) * Math.sin(ta), cy - (r + 5) * Math.cos(ta), c.th.ink, 2.5);
        c.s += T(c, x, cy + r * .16, pct(d.o * p), {a: 'middle', s: Math.round(r * .46), w: 700}) + T(c, x, cy + r * .5 + 13, fit(d.n, cw - 8, c.bare || slim ? 13 : 17, 700), {a: 'middle', s: c.bare || slim ? 13 : 17, w: 700});
        const w = Math.min(cw - (c.bare || slim ? 14 : 40), 210), s = c.bare || slim ? 11 : 13, lx = x - w / 2, by = cy + r * .5 + (c.bare || slim ? 30 : 42), rh = c.bare || slim ? 17 : 23, word = n => w > 150 ? n : w > 92 ? {A: 'Avail.', P: 'Perf.', Q: 'Quality'}[n[0]] : n[0], lab = Math.max(...names.map(n => tw(word(n), s))) + (w > 150 ? 10 : 6); names.forEach((n, j) => { const y = by + rh * j, q = c.q(.35 + j * .1, .8 + j * .1), bw = w - lab - (w > 150 ? 36 : 30), weak = d === low && j === wk; c.s += T(c, lx, y + 4, word(n), {s, f: c.th.sub}) + R(c, lx + lab, y - 4, bw, 8, c.th.soft, {r: 2}) + R(c, lx + lab, y - 4, bw * clamp(d.v[j]) * q, 8, weak ? c.main : c.tint(.55, c.th.base), {r: 2}) + T(c, lx + w, y + 4, pct(d.v[j]), {a: 'end', s, w: weak ? 700 : 400, o: q}); });
      });
    }},
  'production-target': {ind: 'manufacturing', n: 'Production vs target', use: 'Marks the days that missed target and adds up the shortfall.',
    when: ['Daily or shift output boards', 'Planning overtime to catch up'], avoid: 'different products in one chart. Make one for each.',
    roles: [{k: 'n', name: 'Day or shift', type: 'text', re: /day|date|shift|week|month/i}, {k: 'b', name: 'Target', type: 'num', re: /target|plan/i}, {k: 'v', name: 'Produced', type: 'num', re: /actual|produc|output|made|qty/i}],
    sample: ['Parts made each day against target', '', '', 'Day|Target|Produced\nMon|480|492\nTue|480|455\nWed|480|501\nThu|520|430\nFri|520|524\nSat|300|312'],
    f: c => {
      const D = c.rows, hit = D.filter(d => d.v >= d.b).length, gap = sum(D.map(d => d.v - d.b)), miss = D.filter(d => d.v < d.b), w0 = miss.length ? maxBy(miss, d => d.b - d.v) : null;
      const b = frame(c, `Target met on ${hit} of ${plural(D.length, 'period')}. Overall ${gap < 0 ? `${F(c, -gap)} short` : `${F(c, gap)} ahead`}.${w0 ? ` ${w0.n} missed by the most, ${F(c, w0.b - w0.v)}.` : ''}`, [['Target met', c.th.base], ['Target missed', c.main], ['Target', c.th.ink, 'line']]);
      const h = b.h - 26, mx = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9), Y = v => b.y + 20 + (h - 20) * (1 - v / mx), bw = b.w / D.length, w = Math.min(bw * .64, 80), X = i => b.x + bw * (i + .5); c.s += L(b.x, Y(0), b.x + b.w, Y(0), c.th.sub);
      D.forEach((d, i) => { const p = c.p(i, D.length, .5), ok = d.v >= d.b, x = X(i), s = c.bare ? 12.5 : 16, t = F(c, d.v), tt = `${d.n}\nMade: ${t}\nTarget: ${F(c, d.b)}\n${ok ? 'Ahead' : 'Short'} by ${F(c, Math.abs(d.v - d.b))}`, k = c.q(.15 + i / D.length * .3, .5 + i / D.length * .3), dy = (1 - k) * -26;
        c.s += (ok ? '' : R(c, x - w / 2, Y(d.b), w, Y(d.v) - Y(d.b), c.tint(.18), {o: k, t: tt})) + vbar(c, x - w / 2, w, Y(0), Y(Math.max(0, d.v) * p), ok ? c.th.base : c.main, {t: tt}) + L(x - w / 2 - 6, Y(d.b) + dy, x + w / 2 + 6, Y(d.b) + dy, c.th.ink, 3, '', k); if (tw(t, s, 700) < w - 2 && Y(0) - Y(d.v) > 30) c.s += T(c, x, Y(0) - 11, t, {a: 'middle', s, w: 700, f: on(ok ? c.th.base : c.main), o: p}); });
      xLabels(c, D.map(d => d.n), X, bw, b.y + h + 2);
    }},
  'downtime-table': {ind: 'manufacturing', table: 1, n: 'Downtime table', use: 'Lists machine stops from longest to shortest with their share.',
    when: ['Maintenance planning', 'Shift handover'], avoid: 'raw logs with hundreds of stops. Add them up by reason first, or let the app do it.',
    roles: [{k: 'n', name: 'Machine', type: 'text', re: /machine|line|cell|asset|equip/i}, {k: 'r', name: 'Reason', type: 'text', re: /reason|cause|stop|issue|fault|type/i}, {k: 'v', name: 'Minutes', type: 'num', re: /min|time|duration|downtime|loss/i}],
    sample: ['Machine stops this week', '', ' min', 'Machine|Reason|Minutes\nPress|Die change|165\nGrinder|Wheel dressing|95\nPress|No material|80\nCNC lathe|Tool break|55\nGrinder|Coolant leak|40\nCNC lathe|Power cut|25'], pos: 1,
    f: c => {
      const m = {}; c.rows.forEach(r => { const k = r.n + '\n' + r.r; (m[k] ||= {n: r.n, r: r.r, v: 0, k: 0}).v += Math.max(0, r.v); m[k].k++; }); let D = Object.values(m).filter(d => d.v > 0).sort((a, b) => b.v - a.v); const all = sum(D.map(d => d.v)), top = D.slice(0, 2), many = c.rows.length > D.length; if (many) c.notes.push(`${c.rows.length} stops were added up into ${D.length} machine and reason pairs.`); if (D.length > 20) { c.notes.push('The table shows the 20 longest.'); D = D.slice(0, 20); } let run = 0; D.forEach(d => { d.c = run += d.v; }); grow(c, D.length * 38 + 180);
      const b = frame(c, `${D[0].r} on ${D[0].n} is the longest stop. The top ${plural(top.length, 'stop makes', 'stops make')} ${pct(sum(top.map(d => d.v)) / all)} of ${F(c, all)} lost.`);
      drawTable(c, b, [{h: c.head('n'), f: d => d.n, bold: 1}, {h: c.head('r'), f: d => d.r}, {h: c.head('v'), num: 1, f: d => F(c, d.v), bar: d => d.v / D[0].v, hot: d => top.includes(d)}, {h: 'Share', num: 1, f: d => pct(d.v / all), drop: 1}, {h: 'Running share', num: 1, f: d => pct(d.c / all), drop: 2}], D);
    }},
  'sales-funnel': {ind: 'marketing', n: 'Funnel', use: 'Shows how many people stay at each step and where they leave.',
    when: ['Sign-ups, online orders and lead tracking', 'Choosing which step to improve'], avoid: 'steps that do not follow each other in order.',
    roles: [{k: 'n', name: 'Step', type: 'text', re: /step|stage|phase/i}, {k: 'v', name: 'People', type: 'num', re: /people|user|visitor|count|lead|number/i}],
    sample: ['From first visit to paid order', '', '', 'Step|People\nVisited shop|12400\nViewed product|7900\nAdded to cart|3100\nStarted payment|1900\nPaid|1450'], pos: 1,
    f: c => {
      const D = c.rows.slice(0, 8), mx = Math.max(...D.map(d => d.v), 1e-9); if (c.rows.length > 8) c.notes.push('This chart shows the first 8 steps.'); const kp = D.map((d, i) => i && D[i - 1].v ? d.v / D[i - 1].v : 1); let wi = 1; kp.forEach((v, i) => { if (i && v < kp[wi]) wi = i; });
      const inX = (x, t, s, k) => Math.max(tw(t, s, k) / 2 + 1, Math.min(c.W - tw(t, s, k) / 2 - 1, x)); const b = frame(c, D.length > 1 ? `The biggest loss is at “${D[wi].n}”: ${pct(1 - kp[wi])} leave before it. ${pct(D.at(-1).v / D[0].v, 1)} reach the end.` : `${F(c, D[0].v)} at the first step.`), n = D.length, slim = !c.bare && c.W < 560, gr = slim ? 1.15 : .62, bw = b.w / (n + (n - 1) * gr), gw = bw * gr, up = tw(F(c, D[0].v), c.bare ? 13 : 20, 700) < bw - 8 ? 0 : 20, h = b.h - 40, mid = b.y + up + (h - up) / 2, X = i => b.x + i * (bw + gw), Hh = i => Math.max(D[i].v / mx * (h - up - (c.bare ? 4 : 10)), 3);
      D.forEach((d, i) => { const p = c.p(i, n, .45), hh = Hh(i) * p, s = c.bare ? 13 : 20, x = X(i), f = i === wi && n > 1 ? c.main : c.tint(.82 - .32 * i / n), t = F(c, d.v), inside = tw(t, s, 700) < bw - 8 && Hh(i) > s + 14;
        if (i) { const q = c.p(i, n, .5), px = X(i - 1) + bw, a = Hh(i - 1) / 2, z = Hh(i) / 2, e = a + (z - a) * q, xx = px + gw * q; c.s += P(c, `M${r1(px)} ${r1(mid - a)}C${r1(px + (xx - px) / 2)} ${r1(mid - a)} ${r1(px + (xx - px) / 2)} ${r1(mid - e)} ${r1(xx)} ${r1(mid - e)}V${r1(mid + e)}C${r1(px + (xx - px) / 2)} ${r1(mid + e)} ${r1(px + (xx - px) / 2)} ${r1(mid + a)} ${r1(px)} ${r1(mid + a)}Z`, c.tint(i === wi ? .3 : .16), {o: q > 0 ? 1 : 0, t: `${D[i - 1].n} to ${d.n}\n${pct(kp[i], 1)} continue\n${F(c, Math.max(0, D[i - 1].v - d.v))} leave`}) + T(c, px + gw / 2, mid + 5, pct(kp[i]), {a: 'middle', s: c.bare ? 12 : slim ? 13 : 16, w: 700, o: c.p(i, n, .35)}); }
        c.s += R(c, x, mid - hh / 2, bw, hh, f, {r: 3, t: `${d.n}\n${t}\n${pct(d.v / D[0].v, 1)} of the first step`}) + T(c, inside ? x + bw / 2 : inX(x + bw / 2, t, Math.min(s, 15), 700), inside ? mid + s * .35 : mid - Hh(i) / 2 - 7, t, {a: 'middle', s: inside ? s : Math.min(s, 15), w: 700, f: inside ? on(f) : c.th.ink, o: p}); });
      D.forEach((d, i) => wrap(d.n, bw + gw - 4, c.bare ? 11.5 : 14, 400).forEach((l, k) => { c.s += T(c, inX(X(i) + bw / 2, l, c.bare ? 11.5 : 14, 400), b.y + h + 16 + k * 15, l, {a: 'middle', s: c.bare ? 11.5 : 14, f: c.th.sub}); }));
    }},
  'channel-compare': {ind: 'marketing', n: 'Channel comparison', use: 'Puts spend beside revenue and ranks channels by what they return.',
    when: ['Deciding where the next rupee goes', 'Monthly marketing reviews'], avoid: 'channels with no spend. Their return cannot be worked out.',
    roles: [{k: 'n', name: 'Channel', type: 'text', re: /channel|source|medium|platform/i}, {k: 'b', name: 'Spend', type: 'num', re: /spend|cost|spent|budget/i}, {k: 'v', name: 'Revenue', type: 'num', re: /revenue|sales|return|income/i}],
    sample: ['What each channel brings back', '₹', 'K', 'Channel|Spend|Revenue\nEmail|18|146\nSearch ads|95|342\nInstagram|72|198\nInfluencers|60|105\nPrint|40|32'],
    f: c => {
      const D = c.rows.map(d => ({...d, k: d.b > 0 ? d.v / d.b : null})).sort((a, b) => (b.k ?? -1) - (a.k ?? -1)), K = D.filter(d => d.k != null), rx = v => v == null ? '–' : nf(v, 'en-US', 1) + '×'; grow(c, D.length * 46 + 180);
      const lo = K.at(-1), b = frame(c, K.length ? `${K[0].n} brings back ${rx(K[0].k)} what it costs.${lo !== K[0] ? ` ${lo.n} returns ${rx(lo.k)}${lo.k < 1 ? ', so it loses money' : ''}.` : ''}` : 'No channel has spend, so return cannot be worked out.', [['Spend', c.tint(.45, c.th.base)], ['Revenue', c.main]]);
      const s = c.bare ? 12 : 15, big = c.bare ? 17 : 27, lab = Math.min(Math.max(...D.map(d => tw(d.n, s, 700))), b.w * .28) + 12, rt = Math.max(...D.map(d => tw(rx(d.k), big, 700))) + 10, vw = Math.max(...D.map(d => tw(F(c, d.v), s - 1))) + 12, W = b.w - lab - rt - vw, mx = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9), rh = b.h / D.length, bh = Math.min(rh * .34, 20);
      D.forEach((d, i) => { const p = c.p(i, D.length, .5), q = c.p(i + .5, D.length + .5, .5), y = b.y + rh * (i + .5), x = b.x + lab, t = `${d.n}\nSpend: ${F(c, d.b)}\nRevenue: ${F(c, d.v)}\nReturn: ${rx(d.k)}`; if (i) c.s += L(b.x, y - rh / 2, b.x + b.w, y - rh / 2, c.th.grid); c.s += T(c, b.x, y + 5, fit(d.n, lab - 10, s, 700), {s, w: 700}) + R(c, x, y - bh - 1, Math.max(0, d.b) / mx * W * p, bh, c.tint(.45, c.th.base), {r: 2, t}) + R(c, x, y + 1, Math.max(0, d.v) / mx * W * q, bh, c.main, {r: 2, t}) + (bh > 9 ? T(c, x + Math.max(0, d.b) / mx * W + 6, y - bh / 2 + 3.5, F(c, d.b), {s: s - 1, f: c.th.sub, o: p}) + T(c, x + Math.max(0, d.v) / mx * W + 6, y + bh / 2 + 5.5, F(c, d.v), {s: s - 1, o: q}) : '') + T(c, b.x + b.w, y + big * .36, d.k == null ? '–' : rx(d.k * q), {a: 'end', s: big, w: 700, o: q}); });
    }},
  'campaign-trend': {ind: 'marketing', n: 'Campaign trend', use: 'Follows results week by week and marks the best point.',
    when: ['Seeing if a campaign is growing or tiring', 'Comparing up to four campaigns'], avoid: 'measures with very different sizes, such as clicks and rupees.',
    roles: [{k: 'n', name: 'Week or date', type: 'text', re: /week|date|day|month|period/i}, {k: 'm', name: 'Lines to draw', type: 'multi', re: /./, max: 4}],
    sample: ['Orders from three campaigns', '', '', 'Week|Festive offer|New arrivals|Win-back\nWk 1|120|90|60\nWk 2|210|118|72\nWk 3|390|141|70\nWk 4|520|160|88\nWk 5|430|196|95\nWk 6|260|228|91\nWk 7|180|261|104\nWk 8|150|302|110'],
    f: c => {
      const m = c.multi.slice(0, 4), D = c.rows, n = D.length, S = m.map((name, j) => { const v = D.map(d => d.m[j]), i = v.reduce((a, x, k) => x != null && (a < 0 || x > v[a]) ? k : a, -1); return {name, v, i, j, last: v.findLastIndex(x => x != null)}; }).filter(s => s.i >= 0), best = maxBy(S, s => s.v[s.i]);
      const lead = maxBy(S, s => s.v[n - 1] ?? -Infinity), b = frame(c, `${best.name} peaked in ${D[best.i].n} at ${F(c, best.v[best.i])}.${S.length > 1 ? ` By ${D[n - 1].n}, ${lead === best ? 'it still leads' : `${lead.name} leads`} with ${F(c, lead.v[n - 1])}.` : ''}`);
      const vals = S.flatMap(s => s.v.filter(x => x != null)), tk = nice(Math.min(0, ...vals), Math.max(0, ...vals)), tl = tickW(c, tk, v => F(c, v)), s = c.bare ? 12 : 14, rt = Math.min(Math.max(...S.map(q => tw(q.name, s, 700))), b.w * (c.W < 560 && !c.bare ? .36 : .26)) + 14, q = {x: b.x + tl, y: b.y + (c.bare ? 24 : 30), w: b.w - tl - rt, h: b.h - (c.bare ? 48 : 58)}, Y = v => q.y + (tk.at(-1) - v) / (tk.at(-1) - tk[0]) * q.h, X = i => q.x + (n > 1 ? i / (n - 1) : .5) * q.w;
      yTicks(c, q, tk, Y, v => F(c, v)); const ends = {}; let last = -99; [...S].sort((a, z) => z.v[z.last] - a.v[a.last]).forEach(k => { ends[k.j] = last = Math.max(Y(k.v[k.last]), last + s + 4); }); const push = last - (q.y + q.h + 6); if (push > 0) { let nx = q.y + q.h + 6; [...S].sort((a, z) => a.v[a.last] - z.v[z.last]).forEach(k => { ends[k.j] = Math.min(ends[k.j], nx); nx = ends[k.j] - s - 4; }); }
      const k = ease(c.t * 1.15); [...S].reverse().forEach(z => { const f = c.pal[z.j], pts = z.v.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean), cut = partial(pts, k); if (z === best) c.s += P(c, poly(cut) + `L${r1(cut.at(-1)[0])} ${r1(Y(0))}L${r1(cut[0][0])} ${r1(Y(0))}Z`, f, {o: .13}); c.s += P(c, poly(cut), 'none', {s: f, w: z === best ? 3.5 : 2.5}) + C(c, ...cut.at(-1), 5, f) + L(q.x + q.w + 6, Y(z.v[z.last]), q.x + q.w + 12, ends[z.j], f, 1.5, '', c.q(.75, 1)) + T(c, q.x + q.w + 14, ends[z.j] + 4.5, fit(z.name, rt - 14, s, 700), {s, w: 700, o: c.q(.75, 1)}); });
      const o = c.q(.7, .95), px = X(best.i), py = Y(best.v[best.i]), t = `Peak ${F(c, best.v[best.i])}`, hw = tw(t, s, 700) / 2 + 8, lx = Math.max(q.x + hw, Math.min(q.x + q.w - hw, px)); c.s += C(c, px, py, 7 * pop((c.t - .65) / .3), c.pal[best.j]) + R(c, lx - hw, py - 34, hw * 2, 22, c.th.ink, {r: 3, o}) + T(c, lx, py - 18, t, {a: 'middle', s, w: 700, f: c.th.bg, o});
      if (!c.bare && !c.exp && c.t >= 1) D.forEach((d, i) => { const w = q.w / Math.max(1, n - 1); c.s += R(c, X(i) - w / 2, q.y, w, q.h, 'transparent', {k: 'hit', t: `${d.n}${S.map(z => `\n${z.name}: ${F(c, z.v[i])}`).join('')}`}); });
      const st = Math.ceil((Math.max(...D.map(d => tw(d.n, 12))) + 12) / (q.w / Math.max(1, n - 1))); D.forEach((d, i) => { if (i % st === 0) c.s += T(c, X(i), b.y + b.h - 4, d.n, {a: 'middle', s: 12, f: c.th.sub}); });
    }},
  'retention-grid': {ind: 'marketing', n: 'Customer retention', use: 'Shows how many customers come back in the months after they join.',
    when: ['Checking if new customers stay', 'Seeing if a change improved loyalty'], avoid: 'less than three months of history.',
    roles: [{k: 'n', name: 'Joined in', type: 'text', re: /join|cohort|month|week|sign/i}, {k: 'm', name: 'Active customers, month by month', type: 'multi', re: /./, min: 3}],
    sample: ['Customers still buying after they join', '', '', 'Joined|Month 0|Month 1|Month 2|Month 3|Month 4|Month 5\nJan|420|231|176|147|130|122\nFeb|465|265|209|177|163|\nMar|510|316|260|224||\nApr|488|322|273|||\nMay|540|378||||\nJun|575|||||'], hint: 'The first number column is how many joined. The rest is how many were still active.',
    f: c => {
      const m = c.multi, D = c.rows, per = D.map(r => r.m.map(v => v == null || !r.m[0] ? null : v / r.m[0])), avg = j => { const v = per.map(r => r[j]).filter(x => x != null); return v.length ? sum(v) / v.length : null; }, J = Math.min(3, m.length - 1), a1 = avg(1), aJ = avg(J); grow(c, D.length * 36 + 170);
      const b = frame(c, `On average ${pct(a1 ?? 0)} are still active in ${m[1]}${J > 1 && aJ != null ? ` and ${pct(aJ)} in ${m[J]}` : ''}.`), s = c.bare ? 12 : 15, lab = Math.min(Math.max(tw(c.head('n'), s, 700), ...D.map(d => tw(d.n, s, 700))), b.w * .24) + 14, jw = Math.max(...D.map(d => tw(F(c, d.m[0]), s))) + 16, hh = c.bare ? 24 : 34, w = (b.w - lab - jw) / (m.length - 1), h = Math.min((b.h - hh) / D.length, 64), seen = per.flatMap(r => r.slice(1)).filter(x => x != null), lo = Math.min(...seen), hi = Math.max(...seen), sh = m.every(x => /\d+$/.test(x)) && Math.max(...m.map(x => tw(x, s))) > w - 4;
      c.s += T(c, b.x, b.y + hh - 11, c.head('n'), {s, w: 700, f: c.th.sub}) + T(c, b.x + lab + jw - 12, b.y + hh - 11, 'New', {a: 'end', s, f: c.th.sub}); m.slice(1).forEach((t, j) => { c.s += T(c, b.x + lab + jw + w * (j + .5), b.y + hh - 11, fit(sh ? t.match(/\d+$/)[0] : t, w - 4, s), {a: 'middle', s, f: c.th.sub}); });
      D.forEach((d, i) => { const y = b.y + hh + h * i; c.s += T(c, b.x, y + h / 2 + 5, fit(d.n, lab - 8, s, 700), {s, w: 700}) + T(c, b.x + lab + jw - 12, y + h / 2 + 5, F(c, d.m[0]), {a: 'end', s, f: c.th.sub}); per[i].slice(1).forEach((v, j) => { if (v == null) return; const p = pop((c.t * (D.length + m.length) * 1.25 - i - j) / 3), f = c.tint(.1 + .9 * (hi === lo ? .5 : (v - lo) / (hi - lo))), cx = b.x + lab + jw + w * (j + .5), cy = y + h / 2; c.s += R(c, cx - (w - g) / 2 * p, cy - (h - g) / 2 * p, (w - g) * p, (h - g) * p, f, {r: 3, t: `Joined ${d.n}, ${m[j + 1]}\n${F(c, d.m[j + 1])} of ${F(c, d.m[0])} still active (${pct(v, 1)})`}); if (tw(pct(v), s, 700) < w - 2) c.s += T(c, cx, cy + s * .36, pct(v), {a: 'middle', s, w: 700, f: on(f), o: p}); }); });
    }},
  'campaign-table': {ind: 'marketing', table: 1, n: 'Campaign table', use: 'Works out cost per order and return, then ranks your campaigns.',
    when: ['Weekly reports to a manager or client', 'Choosing campaigns to stop or grow'], avoid: 'campaigns that run for different goals. Split them first.',
    roles: [{k: 'n', name: 'Campaign', type: 'text', re: /campaign|name|ad\b|ad set/i}, {k: 'b', name: 'Spend', type: 'num', re: /spend|cost|spent|budget/i}, {k: 'q', name: 'Orders or leads', type: 'num', re: /order|conver|lead|sale\b|signup/i}, {k: 'v', name: 'Revenue', type: 'num', re: /revenue|sales|value|income/i}],
    sample: ['Campaign results, best return first', '₹', '', 'Campaign|Spend|Orders|Revenue\nFestive offer|62000|414|289800\nNew arrivals|48000|236|177000\nWin-back email|9000|96|67200\nReels boost|38000|121|84700\nWeekend sale|25000|64|41600'],
    f: c => {
      const D = c.rows.map(d => ({...d, k: d.b > 0 ? d.v / d.b : null, u: d.q > 0 ? d.b / d.q : null})).sort((a, b) => (b.k ?? -1) - (a.k ?? -1)), K = D.filter(d => d.k != null), U = D.filter(d => d.u != null), rx = v => v == null ? '–' : nf(v, 'en-US', 1) + '×', dear = U.length ? maxBy(U, d => d.u) : null; grow(c, D.length * 40 + 180);
      const b = frame(c, (K.length ? `${K[0].n} returns the most, ${rx(K[0].k)} its cost.` : 'Add spend to see returns.') + (dear ? ` ${dear.n} pays the most for each result, ${F(c, Math.round(dear.u))}.` : '')), mx = K.length ? K[0].k : 1;
      drawTable(c, b, [{h: c.head('n'), f: d => d.n, bold: 1}, {h: c.head('b'), num: 1, f: d => F(c, d.b), drop: 2}, {h: c.head('q'), num: 1, f: d => fmtN(d.q, c.o.format), drop: 3}, {h: 'Cost each', num: 1, f: d => d.u == null ? '–' : F(c, Math.round(d.u)), drop: 1}, {h: c.head('v'), num: 1, f: d => F(c, d.v), drop: 4}, {h: 'Return', num: 1, bold: 1, f: d => rx(d.k), bar: d => (d.k || 0) / mx, hot: d => d === K[0]}], D);
    }}
};

/* ---------- render ---------- */
const prepare = (id, o) => {
  const q = CHARTS[id], M = o.map, miss = q.roles.filter(r => r.type === 'multi' ? (M[r.k] || []).length < (r.min || 1) : M[r.k] == null || M[r.k] < 0 || M[r.k] >= o.cols.length);
  if (miss.length) return {bad: `Choose a column for ${miss.map(r => `“${r.name}”`).join(' and ')}.${miss.some(r => r.min) ? ' This chart needs at least three number columns.' : ''}`};
  let skip = 0; const rows = [], notes = [];
  o.rows.forEach(r => { if (!r.some(x => String(x).trim())) return; const d = {}; let ok = true; q.roles.forEach(k => { if (k.type === 'text') d[k.k] = String(r[M[k.k]] ?? '').trim(); else if (k.type === 'num') { d[k.k] = num(r[M[k.k]]); if (d[k.k] == null) ok = false; } else { d[k.k] = M[k.k].map(j => num(r[j])); if (d[k.k].every(v => v == null) || (k.min && !(d[k.k][0] > 0))) ok = false; } }); ok ? rows.push(d) : skip++; });
  if (skip) notes.push(`${plural(skip, 'row')} left out because a number is missing.`);
  if (!rows.length) return {bad: 'There are no numbers to draw yet. Check that the right columns are chosen, or type some numbers in the table.'};
  if (q.pos && !rows.some(r => r.v > 0)) return {bad: 'This chart needs numbers above zero.'};
  const mk = q.roles.find(r => r.type === 'multi'); if (mk && rows.flatMap(r => r.m).every(v => v == null)) return {bad: 'There are no numbers in the chosen columns.'};
  if (mk?.max && M[mk.k].length > mk.max) notes.push(`This chart draws the first ${mk.max} number columns.`);
  return {rows, notes, multi: mk ? M[mk.k].map(j => o.cols[j] || `Column ${j + 1}`) : []};
};
/* Small pictures for lists: the shape of your data with no text. A shrunken chart is unreadable at this size */
const mini = (id, o, dark) => {
  const q = CHARTS[id], r = prepare(id, o), W = 120, H = 72, pal = palette(q.ind, o, dark), [a, b] = slots(id, o), bg = dark ? '#262c2a' : '#ffffff', base = pal[5], main = pal[a], alt = pal[b], soft = (f, x = .2) => mix(bg, f, x), S = []; if (dark) o = {...o, bg: 'dark'};
  const box = (x, y, w, h, f, k = 1.5) => { if (w > 0 && h > 0) S.push(`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${Math.min(k, w / 2, h / 2)}" fill="${f}"/>`); }, line = (p, f, w = 2.5) => S.push(`<path d="${poly(p)}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`), dot = (p, f, k = 3) => S.push(`<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${k}" fill="${f}"/>`);
  const cols = (D, n = 10) => { const d = D.slice(0, n), s = W / d.length, w = Math.min(s * .7, 22); return d.map((v, i) => ({v, x: s * (i + .5) - w / 2, m: s * (i + .5), w})); }, scale = (lo, hi) => v => H - 2 - (v - lo) / (hi - lo || 1) * (H - 4), rowsOf = (D, n = 5) => { const d = D.slice(0, n), s = H / d.length; return d.map((v, i) => ({v, y: s * i, s, m: s * (i + .5)})); };
  const D = r.rows || [], draw = {
    'profit-waterfall': () => { let run = 0; const E = D.map((d, i) => { const t = !i || TOTAL.test(d.n.trim()), s = t && i ? 0 : run; if (!t || !i) run += d.v; return {s: t ? 0 : s, z: run, t, v: d.v}; }), Y = scale(Math.min(0, ...E.map(e => e.z)), Math.max(0, ...E.map(e => e.z))); cols(E).forEach(({v: e, x, w}) => box(x, Math.min(Y(e.s), Y(e.z)), w, Math.max(2, Math.abs(Y(e.s) - Y(e.z))), e.t ? base : e.v < 0 ? alt : main)); },
    'budget-actual': () => { const M = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9); rowsOf(D).forEach(({v: d, m}) => { const over = o.x.up ? d.v < d.b : d.v > d.b; box(0, m - 5, Math.max(0, d.b) / M * W, 10, soft(base)); box(0, m - 2.5, Math.max(0, d.v) / M * W, 5, over ? alt : main); }); },
    'cash-flow': () => { const M = Math.max(...D.map(d => Math.abs(d.a)), 1e-9), Z = Math.max(...D.map(d => Math.abs(d.z)), 0), Y = scale(-Z, M); cols(D, 12).forEach(({v: d, x, w}) => { box(x, Y(Math.abs(d.a)), w, Y(0) - Y(Math.abs(d.a)) - 1, main); box(x, Y(0) + 1, w, Y(-Math.abs(d.z)) - Y(0) - 1, alt); }); },
    'expense-split': () => { const E = fold(D.filter(d => d.v > 0), 6), t = sum(E.map(d => d.v)), at = k => { let s = 0; return E.findIndex(d => (s += d.v / t) > k + 1e-9); }; for (let i = 0; i < 60; i++) { const k = at((i + .5) / 60); box(i % 10 * 12 + 1, Math.floor(i / 10) * 12 + 1, 10, 10, k < 5 ? pal[Math.max(0, k)] : base, 2); } },
    'defect-pareto': () => { const m = {}; D.forEach(d => { m[d.n] = (m[d.n] || 0) + Math.max(0, d.v); }); const E = fold(Object.entries(m).map(([n, v]) => ({n, v})).filter(d => d.v > 0), 8), t = sum(E.map(d => d.v)), Y = scale(0, t); let s = 0; const p = []; cols(E).forEach(({v: d, x, w, m}) => { box(x, Y(d.v), w, H - 2 - Y(d.v), s < t * .8 - 1e-9 ? main : soft(base, .35)); p.push([m, Y(s += d.v)]); }); line(p, base, 2); },
    'control-chart': () => { const E = D.slice(-20), V = D.map(d => d.v), m = sum(V) / V.length, mr = V.length > 1 ? sum(V.slice(1).map((v, i) => Math.abs(v - V[i]))) / (V.length - 1) : 0, U = m + 2.66 * mr, L0 = m - 2.66 * mr, lo = Math.min(L0, ...V), hi = Math.max(U, ...V), Y = v => 5 + (hi - v) / (hi - lo || 1) * (H - 10), X = i => 4 + i / Math.max(1, E.length - 1) * (W - 8); box(0, Y(U), W, Y(L0) - Y(U), soft(base, .13), 2); line(E.map((d, i) => [X(i), Y(d.v)]), base, 2); E.forEach((d, i) => { if (mr > 0 && (d.v > U || d.v < L0)) dot([X(i), Y(d.v)], main, 4.5); }); },
    'machine-oee': () => { const k = Math.max(...D.flatMap(d => [d.a, d.p, d.q])) <= 1.5 ? 1 : 100, all = D.map(d => d.a * d.p * d.q / k ** 3), low = Math.min(...all), E = all.length > 1 ? [Math.max(...all), low] : all, s = W / E.length, R0 = Math.min(s / 2 - 3, 30), A = 2.1; E.forEach((v, i) => { const x = s * (i + .5), y = H / 2 + R0 * .25, d = (z, f) => S.push(`<path d="${arc(x, y, r1(R0 * .66), r1(R0), -A, z)}" fill="${f}"/>`); d(A, soft(base, .18)); if (v > .01) d(-A + 2 * A * clamp(v), i === E.length - 1 ? main : base); }); },
    'production-target': () => { const M = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9), Y = v => H - 2 - Math.max(0, v) / M * (H - 8); cols(D).forEach(({v: d, x, w}) => { const ok = d.v >= d.b; if (!ok) box(x, Y(d.b), w, Y(d.v) - Y(d.b), soft(main, .25)); box(x, Y(d.v), w, H - 2 - Y(d.v), ok ? base : main); }); },
    'sales-funnel': () => { const E = D.slice(0, 6), M = Math.max(...E.map(d => d.v), 1e-9), s = W / E.length, w = s * .64, h = E.map(d => Math.max(3, d.v / M * H) / 2), y = H / 2; let wi = 1; E.forEach((d, i) => { if (i && d.v / (E[i - 1].v || 1) < E[wi].v / (E[wi - 1].v || 1)) wi = i; }); E.forEach((d, i) => { const x = i * (W - w) / Math.max(1, E.length - 1), n = (i + 1) * (W - w) / Math.max(1, E.length - 1); if (i < E.length - 1) S.push(`<path d="M${r1(x + w - 1)} ${r1(y - h[i])}L${r1(n + 1)} ${r1(y - h[i + 1])}V${r1(y + h[i + 1])}L${r1(x + w - 1)} ${r1(y + h[i])}Z" fill="${soft(main)}"/>`); box(x, y - h[i], w, h[i] * 2, i === wi ? main : soft(main, .7)); }); },
    'channel-compare': () => { const E = [...D].sort((a, b) => b.v / (b.b || 1e9) - a.v / (a.b || 1e9)), M = Math.max(...D.flatMap(d => [d.b, d.v]), 1e-9); rowsOf(E, 4).forEach(({v: d, m}) => { box(0, m - 6.5, Math.max(1, d.b / M * W), 5.5, soft(base, .4)); box(0, m + .5, Math.max(1, d.v / M * W), 5.5, main); }); },
    'campaign-trend': () => { const n = D.length, V = D.flatMap(d => d.m.slice(0, 4)).filter(v => v != null), Y = (f => v => 3 + (f(v) - 2) / (H - 4) * (H - 6))(scale(Math.min(0, ...V), Math.max(...V, 1e-9))), J = Math.min(4, D[0].m.length), pts = j => D.map((d, i) => d.m[j] == null ? null : [3 + i / Math.max(1, n - 1) * (W - 6), Y(d.m[j])]).filter(Boolean), top = Array.from({length: J}, (_, j) => j).reduce((x, j) => Math.max(...D.map(d => d.m[j] ?? -1e99)) > Math.max(...D.map(d => d.m[x] ?? -1e99)) ? j : x, 0), P0 = pts(top); if (P0.length) S.push(`<path d="${poly(P0)}L${r1(P0.at(-1)[0])} ${H - 3}L${r1(P0[0][0])} ${H - 3}Z" fill="${soft(pal[top], .15)}"/>`); for (let j = J; j--;) if (pts(j).length) line(pts(j), pal[j], j === top ? 3 : 2); },
    'retention-grid': () => { const E = D.slice(0, 5), n = Math.min(6, Math.max(...E.map(d => d.m.length)) - 1), w = W / n, h = H / E.length, P0 = E.map(d => d.m.slice(1, n + 1).map(v => v == null ? null : v / d.m[0])), A = P0.flat().filter(v => v != null), lo = Math.min(...A), hi = Math.max(...A); P0.forEach((p, i) => p.forEach((v, j) => box(j * w + 1, i * h + 1, w - 2, h - 2, v == null ? soft(base, .07) : soft(main, .2 + .8 * (hi === lo ? .5 : (v - lo) / (hi - lo))), 2))); }
  }, table = () => { const E = rowsOf([0, ...D.slice(0, 4)], 5), num = d => d && (d.m ? Math.abs(d.m.at(-1) || 0) : id === 'campaign-table' ? d.v / (d.b || 1e9) : Math.max(0, d.v)), M = Math.max(...D.slice(0, 4).map(num), 1e-9); E.forEach(({v: d, m}, i) => { if (!i) { box(0, m - 2, 34, 4, base); box(76, m - 2, 44, 4, base); box(0, H / 5 - 1, W, 1.5, base, 0); return; } box(0, m - 2, 26 + (i * 7) % 16, 4, soft(base, .35)); box(76, m - 3, 44, 6, soft(base, .12)); box(76, m - 3, Math.max(3, num(d) / M * 44), 6, i === 1 ? main : soft(main, .6)); }); };
  if (r.bad) { [30, 52, 40, 62].forEach((h, i) => box(i * 30 + 4, H - h, 22, h, soft(base, .12), 2)); } else (q.table ? table : draw[id])();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${S.join('')}</svg>`;
};
const render = (id, o, W, H, {t = 1, bare = false, exp = false, dark = o.bg === 'dark', style = ''} = {}) => {
  const q = CHARTS[id], p = prepare(id, o); if (p.bad) return p; if (o.hideT) o = {...o, title: ''}; const pal = palette(q.ind, o, dark), [m, a] = slots(id, o), th = {...SURF[dark ? 'dark' : 'light'], base: pal[5]}; FONT = (FONTS[o.font] || FONTS.archivo)[1];
  const c = {W, H, o, t, bare, exp, th, pal, main: pal[m], alt: pal[a], s: '', ...p, head: k => o.cols[o.map[k]] || q.roles.find(r => r.k === k).name, tint: (x, base = pal[m]) => mix(th.bg, base, x), q: (a, b) => ease((t - a) / (b - a)), p: (i, n, span = .5) => ease((t - i / Math.max(1, n) * (1 - span)) / span)};
  q.f(c); const bg = bare || o.bg === 'none' ? '' : `<rect width="${r1(c.W)}" height="${r1(c.H)}" fill="${th.bg}"/>`;
  return {W: c.W, H: c.H, say: c.say, notes: c.notes, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(c.W)} ${r1(c.H)}" width="${r1(c.W)}" height="${r1(c.H)}" font-family="${FONT}" role="img" aria-label="${esc(`${q.n}: ${bare ? q.use : (o.title ? o.title + '. ' : '') + c.say}`)}">${style}${bg}${c.s}</svg>`};
};
