/* The opening scene: a real sheet of numbers in 3D. Scrolling lays it flat, then lifts one row into a chart.
   Built with three.js. After a change here run: npx esbuild scene.mjs --bundle --minify --format=iife --global-name=Scene3D --outfile=scene.js */
import {WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Mesh, MeshStandardMaterial, PlaneGeometry, BoxGeometry, CanvasTexture, SRGBColorSpace, PCFShadowMap, Vector3, ShadowMaterial} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const COLS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'], ROWS = ['North', 'South', 'East', 'West', 'Online', 'Total'];
const V = [[14, 11, 18, 12, 21, 16, 24, 27], [9, 13, 10, 17, 12, 19, 15, 22], [6, 8, 12, 9, 14, 11, 17, 16], [11, 7, 9, 13, 8, 12, 10, 15], [5, 9, 11, 14, 18, 17, 23, 31]];
V.push(COLS.map((_, j) => V.reduce((s, r) => s + r[j], 0)));
const CW = 1.5, RH = 1, NAME = 1.9, W = NAME + CW * 8, D = RH * 8, BEST = 7;
const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, out = x => 1 - (1 - clamp(x)) ** 4, mix = (a, b, t) => a + (b - a) * t;
const cx = j => -W / 2 + NAME + CW * (j + .5), cz = i => -D / 2 + RH * (i + 1.5);

const paper = font => {
  const k = 150, c = document.createElement('canvas'); c.width = W * k; c.height = D * k; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#e9f1ed'; g.fillRect(0, 0, c.width, RH * k); g.fillRect(0, 7 * RH * k, c.width, RH * k); g.strokeStyle = '#cbd8d1'; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * RH * k); g.lineTo(c.width, i * RH * k); g.stroke(); } for (let j = 0; j <= 8; j++) { const x = (NAME + CW * j) * k; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke(); }
  const t = (s, x, y, w, a) => { g.font = `${w} ${.36 * k}px ${font}`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(s, x * k, y * k); };
  g.fillStyle = '#0c2b22'; ROWS.forEach((r, i) => t(r, .2, RH * (i + 1.5), i === 5 ? 700 : 500, 'left')); COLS.forEach((m, j) => { t(m, NAME + CW * (j + .5), RH / 2, 600, 'center'); t(m, NAME + CW * (j + .5), RH * 7.5, 600, 'center'); }); g.fillStyle = '#33524a'; V.forEach((r, i) => r.forEach((v, j) => t(v, NAME + CW * (j + .5), RH * (i + 1.5), i === 5 ? 700 : 400, 'center')));
  const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.anisotropy = 8; return x;
};

/* Camera stops: [where it stands, what it looks at]. p = 0 hero, .32 flat sheet, .64 chart, 1 the answer */
const STOPS = [[0, [-6.4, 6.4, 13.2], [1.7, .9, -.2]], [.12, [-6.4, 6.4, 13.2], [1.7, .9, -.2]], [.32, [-1.2, 16.5, 7.6], [0, 0, .1]], [.44, [-1.2, 16.5, 7.6], [0, 0, .1]], [.64, [-3.4, 5.4, 15.6], [.6, 1.5, 0]], [.74, [-3.4, 5.4, 15.6], [.6, 1.5, 0]], [.93, [-1.6, 4.4, 14.2], [1.7, 1.8, 0]], [1, [-1.6, 4.4, 14.2], [1.7, 1.8, 0]]];
const lerpStops = p => { let i = 0; while (i < STOPS.length - 2 && p > STOPS[i + 1][0]) i++; const [a, A, At] = STOPS[i], [b, B, Bt] = STOPS[i + 1], t = smooth((p - a) / (b - a)); return [A.map((v, k) => mix(v, B[k], t)), At.map((v, k) => mix(v, Bt[k], t))]; };

export const create = (canvas, {font, labels, still}) => {
  const r = new WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
  const s = new Scene(), bg = new Color('#e8efec'), dim = new Color('#c9d3cf'), now = new Color(); s.background = now;
  const cam = new PerspectiveCamera(32, 1, .1, 80), sky = new HemisphereLight('#ffffff', '#b3c6bd', 1.9), sun = new DirectionalLight('#fffaf0', 1.75); sun.position.set(-9, 13, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -12, right: 12, top: 11, bottom: -11, near: 1, far: 40}); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; s.add(sky, sun);
  const floorM = new ShadowMaterial({color: '#0c2b22', opacity: .2}), floor = new Mesh(new PlaneGeometry(160, 160), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = -.32; floor.receiveShadow = true; s.add(floor);
  const edge = new MeshStandardMaterial({color: '#f7faf8', roughness: .9}), top = new MeshStandardMaterial({map: paper(font), roughness: .95}), sheet = new Mesh(new RoundedBoxGeometry(W + .3, .3, D + .3, 4, .09), edge); sheet.position.y = -.165; sheet.castShadow = sheet.receiveShadow = true; const face = new Mesh(new PlaneGeometry(W, D), top); face.rotation.x = -Math.PI / 2; face.position.y = .001; face.receiveShadow = true; s.add(sheet, face);
  const geo = new RoundedBoxGeometry(1, 1, 1, 4, .035), white = new Color('#ffffff'), pale = new Color('#a3cdb9'), green = new Color('#006b47'), bars = V.flatMap((row, i) => row.map((v, j) => { const m = new Mesh(geo, new MeshStandardMaterial({color: '#ffffff', roughness: .62})); m.castShadow = m.receiveShadow = true; m.position.set(cx(j), 0, cz(i)); s.add(m); return {m, i, j, v}; }));
  let goal = 0, p = 0, w = 1, h = 1, t0 = 0, load = still ? 1 : 0, mx = 0, my = 0, ax = 0, ay = 0, raf = 0, last = 0; const at = new Vector3();
  const draw = () => {
    const flat = smooth((p - .13) / .16), wide = w / h > 1.05;
    bars.forEach(({m, i, j, v}) => {
      const city = out(load * 1.9 - (j + (5 - i)) * .07) * (1 - smooth((p - .12 - j * .008) / .15)) * (i === 5 ? v / 111 * 3.6 : v / 31 * 2.5), up = i === 5 ? out((p - .46 - j * .012) / .13) * v / 111 * 4.4 : 0, H = Math.max(city, up);
      m.visible = H > .012; m.scale.set(mix(.86, 1.02, up > 0 ? 1 : 0), Math.max(H, .012), i === 5 ? .7 : .62); m.position.y = H / 2;
      const win = i === 5 && j === BEST ? Math.max(1 - flat, smooth((p - .74) / .1)) : 0; m.material.color.copy(white).lerp(pale, i === 5 && up > 0 ? .75 : 0).lerp(green, win);
    });
    const shade = smooth((p - .15) / .14) * (1 - smooth((p - .45) / .12)); now.copy(bg).lerp(dim, shade); sun.intensity = mix(1.75, .7, shade); sky.intensity = mix(1.9, 1.65, shade);
    const [a, b] = lerpStops(p), far = wide ? mix(1.72, 1.62, smooth((p - .1) / .2)) * Math.max(1, 1.62 / (w / h)) : mix(2.75, 3.15, smooth((p - .1) / .2)); cam.position.set(b[0] + (a[0] - b[0]) * far + ax * .5, b[1] + (a[1] - b[1]) * far - ay * .3, b[2] + (a[2] - b[2]) * far); cam.lookAt(...b);
    /* leave room for the words: left on a wide screen, top on a phone */
    cam.setViewOffset(w, h, wide ? -w * mix(.225, .2, smooth((p - .1) / .2)) : 0, wide ? 0 : -h * .2, w, h); r.render(s, cam);
    labels(COLS.map((m, j) => { const v = V[5][j], H = v / 111 * 4.4; at.set(cx(j), H + .1, cz(5)).project(cam); return {x: (at.x + 1) / 2 * w, y: (1 - at.y) / 2 * h, v, name: m, best: j === BEST, o: smooth((p - .57 - j * .008) / .05)}; }), p);
  };
  const tick = n => { const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (load < 1) { t0 ||= n; load = Math.min(1, (n - t0) / 2200); } const k = still ? 1 : 1 - Math.exp(-dt * 9); p += (goal - p) * k; ax += (mx - ax) * k * .5; ay += (my - ay) * k * .5; draw(); raf = load < 1 || Math.abs(goal - p) > .0004 || Math.abs(mx - ax) + Math.abs(my - ay) > .004 ? requestAnimationFrame(tick) : 0; };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  return {
    size(a, b) { w = a; h = b; r.setSize(a, b, false); cam.aspect = a / b; cam.updateProjectionMatrix(); wake(); }, go(x) { goal = x; wake(); }, point(x, y) { if (!still) { mx = x; my = y; wake(); } }, stop() { cancelAnimationFrame(raf); raf = 0; }, wake,
    repaint() { top.map.dispose(); top.map = paper(font); wake(); }
  };
};
