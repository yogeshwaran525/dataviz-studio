/* Fonts and colour themes. A theme is six colours: main, second, third, fourth, fifth and quiet (totals, the rest). */
const FONTS = {archivo: ['Archivo', 'Archivo,Arial,sans-serif'], 'dm-sans': ['DM Sans', "'DM Sans',Arial,sans-serif"], overpass: ['Overpass', 'Overpass,Arial,sans-serif'], poppins: ['Poppins', 'Poppins,Arial,sans-serif'], nunito: ['Nunito', 'Nunito,Arial,sans-serif'], 'source-serif-4': ['Source Serif', "'Source Serif 4',Georgia,serif"], 'roboto-slab': ['Roboto Slab', "'Roboto Slab',Georgia,serif"], 'ibm-plex-mono': ['Plex Mono', "'IBM Plex Mono',Consolas,monospace"]};
const QUIET = '#3b5566';
const THEMES = {
  ledger: {name: 'Ledger', c: ['#00794f', '#d2691e', '#3a6ea5', '#b8860b', '#8a5a9e', '#23443a']}, paper: {name: 'Paper', c: ['#ee4f22', '#e39a1f', '#0095a8', '#7d3fa0', '#7a9a1e', '#1d1b2c'], good: 2}, industry: {name: 'Industry'}, ocean: {name: 'Ocean', c: ['#0a7ea4', '#f26d5b', '#2f4fb5', '#d99a00', '#4f9a5f', '#37506b']}, forest: {name: 'Forest', c: ['#20814a', '#e08a2b', '#3b66b8', '#c0587f', '#a08a00', '#46584c']}, sunset: {name: 'Sunset', good: 1, c: ['#d9432f', '#2f77b0', '#e09a10', '#7d4fa0', '#2a9d8f', '#5b4a57']},
  berry: {name: 'Berry', c: ['#8e2f8f', '#e08a1e', '#2c8fb0', '#d1495b', '#4a66c0', '#54486b']}, safe: {name: 'Colour-blind safe', c: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#d55e00', '#4d5a63']}, print: {name: 'Black and white', c: ['#1f1f1f', '#8c8c8c', '#555555', '#b8b8b8', '#707070', '#444444']}
};
let mine = {}; /* themes people save: {id: {name, c}} */
const themeOf = id => Object.hasOwn(mine, id) ? mine[id] : Object.hasOwn(THEMES, id) ? THEMES[id] : THEMES.industry;
/* The same colour, lightened only as far as it must be to read on the dark background */
const forDark = h => { let c = h; for (let i = 0; i < 12 && (lum(c) + .05) / (lum(SURF.dark.bg) + .05) < 4.2; i++) c = mix(c, '#ffffff', .12); return c; };
/* Red and orange read as bad news. Where a chart sets good against bad, themes led by such a colour lend it to the bad side */
const GOODBAD = new Set(['profit-waterfall', 'budget-actual', 'cash-flow']), ALERT = new Set(['control-chart', 'machine-oee', 'production-target']), WARN = {ledger: 1, ocean: 1, forest: 1, berry: 1, safe: 4};
/* These charts use their main colour for the problem, so it must not be a theme's green or blue */
const slots = (id, o) => { if (ALERT.has(id)) return WARN[o.theme] ? [WARN[o.theme], 0] : [0, 1]; const g = GOODBAD.has(id) && themeOf(o.theme).good; return g ? [g, 0] : [0, 1]; };
const palette = (ind, o, dark) => { const t = themeOf(o.theme), base = t.c ? t.c.map(h => dark ? forDark(h) : h) : [...IND[ind][dark ? 'd' : 'l'], dark ? SURF.dark.base : QUIET]; return base.map((h, i) => o.cs?.[i] || h); };
