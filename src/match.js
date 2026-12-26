/* Suggests charts from a description of someone's work. It matches words on the device; nothing is sent anywhere. */
const SAYS = {
  'profit-waterfall': 'profit:3 loss:3 income:2 revenue:1 margin:3 pnl:4 p&l:4 earnings:3 waterfall:5 result:1 expense:1 cost:1',
  'budget-actual': 'budget:4 actual:3 plan:2 planned:2 variance:4 overspend:4 overspent:4 spending:2 department:2 forecast:2 limit:1',
  'cash-flow': 'cash:4 cashflow:5 bank:3 balance:2 inflow:4 outflow:4 payment:2 receipt:2 liquidity:4 runway:4 loan:2 salary:1',
  'expense-split': 'expense:3 split:4 share:3 breakdown:4 percentage:2 percent:2 portion:3 cost:2 pie:4 donut:4 rent:2 spending:2 category:2 part:1',
  'financial-table': 'statement:4 balance:1 sheet:1 yearly:2 annual:3 year:2 board:2 audit:3 accounts:2 accounting:2 table:2 growth:1 income:1',
  'defect-pareto': 'defect:5 reject:4 rejection:4 pareto:5 complaint:3 cause:3 reason:2 scrap:4 quality:2 root:2 fault:3 problem:2 issue:2 rework:3 error:2 casting:2 rank:1',
  'control-chart': 'control:4 process:2 stable:4 steady:4 diameter:4 dimension:4 temperature:3 thickness:4 weight:3 spc:5 tolerance:4 variation:4 measurement:3 measure:1 reading:3 sample:2 batch:2 limit:2 quality:1',
  'machine-oee': 'oee:5 machine:3 efficiency:4 availability:4 performance:2 utilisation:3 utilization:3 equipment:3 uptime:3 speed:2 compare:1',
  'production-target': 'production:4 target:4 output:4 shift:3 units:2 daily:2 made:1 produced:3 shortfall:3 plan:1 capacity:2 parts:2 goal:2 achieve:2',
  'downtime-table': 'downtime:5 breakdown:3 stop:3 stoppage:4 maintenance:4 idle:3 repair:3 machine:1 minutes:2 list:1 table:1',
  'sales-funnel': 'funnel:5 sales:2 conversion:4 leads:3 lead:3 signup:3 checkout:4 cart:4 drop:2 step:3 stage:3 visitor:3 website:2 pipeline:3 enquiry:3 inquiry:3 order:1 recruitment:3 hiring:3 admission:3',
  'channel-compare': 'channel:4 roi:4 roas:4 ads:3 ad:3 instagram:3 facebook:3 google:2 email:2 return:2 spend:3 compare:2 influencer:3 seo:2 budget:1 best:1 social:2',
  'campaign-trend': 'trend:4 weekly:3 monthly:3 week:2 month:2 growth:3 time:1 over:1 increase:2 decrease:2 rise:2 campaign:2 line:2 traffic:3 followers:3 track:2 history:2 season:3 sales:2',
  'retention-grid': 'retention:5 cohort:5 repeat:4 churn:5 returning:4 loyal:4 loyalty:4 subscriber:3 subscription:3 customer:2 come:1 again:2 renew:3 member:2',
  'campaign-table': 'campaign:4 report:2 client:2 cpc:4 cpa:4 clicks:3 orders:2 cost:1 list:1 table:1 rank:2 agency:3 reels:3'
};
const FIELD = {finance: 'finance financial accountant accounting accounts money tax bank investor cfo', manufacturing: 'manufacturing manufacture factory plant production shopfloor foundry machine machining cnc assembly industrial engineer quality', marketing: 'marketing market marketer advertising ads campaign brand customer social seo ecommerce shop store'};
/* "rejections" and "reject" count as the same word; so does a word with one wrong letter */
const stem = w => w.length > 4 ? w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : w;
const near = (a, b) => { if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false; const d = Math.min(a.length, b.length) > 7 ? 2 : 1; let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; } return row[b.length] <= d; };
const LEXICON = Object.fromEntries(Object.entries(SAYS).map(([id, s]) => [id, s.split(' ').map(x => { const i = x.lastIndexOf(':'); return [stem(x.slice(0, i)), +x.slice(i + 1)]; })])), FIELDS = Object.fromEntries(Object.entries(FIELD).map(([k, s]) => [k, s.split(' ').map(stem)]));
const matchCharts = text => {
  const words = [...new Set((text.toLowerCase().replace(/cash[\s-]flow/g, 'cash cashflow').replace(/sign[\s-]ups?/g, 'signup').replace(/down[\s-]time/g, 'downtime').match(/p&l|[\p{L}\p{N}]+/gu) || []).map(stem))].slice(0, 200), known = new Set([...Object.values(LEXICON).flat().map(x => x[0]), ...Object.values(FIELDS).flat()]);
  const hit = w => known.has(w) ? w : [...known].find(k => near(w, k)), said = [...new Set(words.map(hit).filter(Boolean))].map(k => [k, words.find(w => hit(w) === k)]), has = new Map(said);
  const fields = Object.keys(FIELDS).filter(k => FIELDS[k].some(w => has.has(w))), named = Object.keys(IND).filter(k => has.has(stem(k)));
  const list = Object.keys(LEXICON).map(id => { const why = LEXICON[id].filter(([w]) => has.has(w)).sort((a, b) => b[1] - a[1]), ind = CHARTS[id].ind; return {id, why: why.map(([w]) => has.get(w)), own: sum(why.map(x => x[1])), score: sum(why.map(x => x[1])) + (fields.includes(ind) ? 1 : 0) + (named.includes(ind) ? 3 : 0)}; }).sort((a, b) => b.score - a.score);
  const best = list[0].own; if (!Math.max(...list.map(x => x.own)) || best < 2) { return named.length || fields.length ? {field: (named[0] || fields[0]), list: list.filter(x => (named.length ? named : fields).includes(CHARTS[x.id].ind)).slice(0, 6)} : {list: []}; }
  const top = list.filter(x => x.own >= 2 && x.score >= list[0].score * .45).slice(0, 4), more = list.filter(x => !top.includes(x) && CHARTS[x.id].ind === CHARTS[top[0].id].ind).slice(0, Math.max(0, 3 - top.length));
  return {list: [...top, ...more.map(x => ({...x, why: []}))]};
};
/* "Rent 20, salaries 45, travel 8" or cells copied from a sheet: real numbers, so draw them */
const inlineTable = text => {
  const rows = parse(text.trim()), w = Math.max(0, ...rows.map(r => r.length)); if (rows.length > 2 && w > 1 && rows.filter(r => r.length === w && r.some(x => num(x) != null)).length >= rows.length - 2) return rows.map(r => Array.from({length: w}, (_, j) => r[j] ?? ''));
  const p = text.split(/[;\n]|,(?!\d{2,3}\b)|\band\b/i).map(x => x.trim()).filter(Boolean), pairs = p.map(x => x.match(/^(\D*[^\d\s:=₹$€£-])\s*[:=-]?\s*([₹$€£]?\s?-?\d[\d,]*\.?\d*\s?(?:%|k|m|l|cr)?)$/i)).filter(Boolean); return pairs.length >= 3 && pairs.length >= p.length - 1 ? [['Item', 'Amount'], ...pairs.map(m => [m[1].trim().replace(/^./u, c => c.toUpperCase()), m[2].trim()])] : null;
};
