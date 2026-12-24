// Ski poster. Flat litho colour, morning sun, sprayed grain instead of gradients, not one outline.
import { heightOn, routes, W, H, R, rng, layer, put, fill, path, rect, ring, gear, starShape, noise, scene, memo, takes, footing, FULL, FOOT, cliffs, ledges, roofs, room, ALL, spikes, hung, adrift, cloth, goggles, collar, halves, sized, powder, hillside, launchPad, racing, runner, dome, bowl, nestShape, ribbon, chevron, SCALE, type Pad, type Scene, type Ball, type Ctx, type Pt, type Style, type Ui, type View, type Frame } from "./kit.ts";
import { letters, measure } from "./lettering.ts";
const SNOW = "#fdfbf3", SHADE = "#6fa3d0", DEEP = "#1c3f74", SKY = "#2e7cb6", AIR = "#a9d8d8", CORAL = "#ea5b3f", SUN = "#ffd25a", PINE = "#1b5a5c", PEACH = "#f9c6a6", ROCK = "#33568c";
const GUESTS = ["#f2a63b", "#5bb0a4", "#e88a9a", "#8f86c9", "#b7c95a"];
const SUNAT = { x: 1512, y: 186, r: 74 };
let base: Ctx, front: Ctx, title: Ctx, tooth: HTMLCanvasElement;
/** The far slope the snowballs roll along: three long curves joined up. */
const HILL: Pt[] = ([[[-20, 690], [260, 640], [420, 770], [700, 788]], [[700, 788], [960, 802], [1090, 740], [1300, 742]], [[1300, 742], [1520, 744], [1700, 640], [1950, 590]]] as Pt[][]).flatMap(([a, b, d, e], n) => Array.from({ length: 25 - +!!n }, (_, i): Pt => { const t = (i + +!!n) / 24, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k]) as Pt; }));
type Curve = (c: Ctx) => void;
const poly = (p: Pt[]): Curve => (c) => path(c, p);
const flat = (c: Ctx, s: Curve, color: string) => { c.fillStyle = color; s(c); c.fill(); };
/** Airbrush through a stencil: dots thin out from the first point to the second. */
function spray(c: Ctx, s: Curve, from: Pt, to: Pt, color: string, strength = 1, box: [number, number, number, number] = [0, 0, W, H]) {
  const [x, y, w, h] = box, l = layer(w, h); l.translate(-x, -y); const g = l.createLinearGradient(...from, ...to); g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, "rgba(0,0,0,0)"); l.fillStyle = g; s(l); l.fill();
  const d = l.getImageData(0, 0, l.canvas.width, l.canvas.height), n = Number.parseInt(color.slice(1), 16), r = rng(Math.round(x + y * 3 + from[0] * 7 + from[1]));
  for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + 3]; if (!a) continue; d.data[i] = n >> 16; d.data[i + 1] = (n >> 8) & 255; d.data[i + 2] = n & 255; d.data[i + 3] = Math.max(0, Math.min(255, a * 0.82 + (r() - 0.5) * 120 * Math.min(1, a / 70))); }
  l.putImageData(d, 0, 0); c.drawImage(l.canvas, x, y, w, h);
}
function tree(c: Ctx, x: number, y: number, h: number) {
  const n = 4; flat(c, poly(rect(x - h * 0.03, y - 8, h * 0.06, 14)), DEEP);
  for (let i = 0; i < n; i++) { const yy = y - h * 0.2 * i - 4, w = h * (0.27 - i * 0.052), t = yy - h * 0.38; flat(c, (k) => { k.beginPath(); k.moveTo(x, t); k.quadraticCurveTo(x + w * 0.35, yy - h * 0.1, x + w, yy); k.quadraticCurveTo(x, yy + h * 0.06, x - w, yy); k.quadraticCurveTo(x - w * 0.35, yy - h * 0.1, x, t); }, PINE); }
  for (let i = 0; i < n; i++) { const yy = y - h * 0.2 * i - 4, w = h * (0.27 - i * 0.052), t = yy - h * 0.38; flat(c, (k) => { k.beginPath(); k.moveTo(x, t); k.quadraticCurveTo(x + w * 0.35, yy - h * 0.1, x + w, yy); k.quadraticCurveTo(x + w * 0.62, yy - h * 0.02, x + w * 0.5, yy - h * 0.055); k.quadraticCurveTo(x + w * 0.2, yy - h * 0.13, x, t); }, SNOW); }
}
function chalet(c: Ctx, x: number, y: number, s: number) {
  flat(c, poly([[x, y], [x, y - 26 * s], [x + 27 * s, y - 45 * s], [x + 54 * s, y - 26 * s], [x + 54 * s, y]]), "#b9553a"); flat(c, poly([[x, y], [x, y - 26 * s], [x + 16 * s, y - 37 * s], [x + 16 * s, y]]), "#8a3b34");
  flat(c, poly([[x - 9 * s, y - 21 * s], [x + 27 * s, y - 47 * s], [x + 63 * s, y - 21 * s], [x + 63 * s, y - 29 * s], [x + 27 * s, y - 57 * s], [x - 9 * s, y - 29 * s]]), SNOW); flat(c, poly(rect(x + 24 * s, y - 24 * s, 9 * s, 11 * s)), SUN); flat(c, poly(rect(x + 38 * s, y - 24 * s, 9 * s, 11 * s)), SUN);
}
async function load() {
  tooth = noise(960, 540, 7, (v, r) => (v > 0.93 ? [255, 252, 242, 26 + r() * 40] : v < 0.05 ? [16, 34, 80, 14 + r() * 18] : [0, 0, 0, 0]));
  base = layer(); const c = base; c.fillStyle = AIR; c.fillRect(0, 0, W, H);
  spray(c, poly(rect(0, 0, W, 760)), [0, -80], [0, 640], SKY, 1.25);
  // One mountain owns the poster. Light from the right, the whole west face in shadow.
  const M: Pt[] = [[-60, 800], [70, 640], [170, 592], [262, 470], [330, 446], [398, 330], [452, 300], [514, 214], [556, 262], [604, 288], [650, 372], [742, 440], [800, 530], [930, 598], [1010, 690], [1150, 800]];
  flat(c, poly(M), SNOW);
  flat(c, poly([[-60, 800], [70, 640], [170, 592], [262, 470], [330, 446], [398, 330], [452, 300], [514, 214], [522, 290], [498, 344], [538, 410], [486, 478], [516, 566], [430, 640], [470, 730], [420, 800]]), SHADE);
  flat(c, poly([[-60, 800], [70, 640], [170, 592], [262, 470], [330, 446], [398, 330], [452, 300], [436, 372], [392, 420], [402, 498], [318, 560], [330, 640], [240, 700], [232, 800]]), "#4b86bf");
  spray(c, poly([[-60, 800], [70, 640], [170, 592], [262, 470], [330, 446], [398, 330], [452, 300], [436, 372], [392, 420], [402, 498], [318, 560], [330, 640], [240, 700], [232, 800]]), [20, 520], [380, 700], DEEP, 0.75, [-60, 200, 600, 620]);
  // Lee sides of the east ridges: every shadow starts at a crest and runs out downhill.
  for (const f of [
    [[556, 262], [604, 288], [650, 372], [742, 440], [724, 470], [700, 520], [664, 474], [640, 500], [610, 410], [580, 380]],
    [[800, 530], [930, 598], [1010, 690], [980, 700], [930, 668], [912, 720], [860, 640], [836, 650]],
    [[522, 500], [560, 560], [610, 590], [640, 660], [700, 700], [742, 800], [640, 800], [600, 700], [560, 670]],
    [[742, 560], [790, 620], [842, 660], [880, 740], [930, 800], [850, 800], [806, 720], [770, 690]],
  ] as Pt[][]) flat(c, poly(f), SHADE);
  spray(c, poly(M), [900, 460], [610, 640], PEACH, 0.8, [500, 200, 680, 620]);
  const N: Pt[] = [[1010, 800], [1130, 640], [1210, 600], [1290, 500], [1346, 470], [1390, 520], [1470, 566], [1540, 540], [1640, 430], [1700, 396], [1768, 470], [1850, 530], [1980, 620], [1980, 820]]; flat(c, poly(N), "#cfe4ea");
  flat(c, poly([[1010, 800], [1130, 640], [1210, 600], [1290, 500], [1346, 470], [1330, 556], [1272, 620], [1290, 700], [1200, 800]]), "#8dbbd9"); flat(c, poly([[1470, 566], [1540, 540], [1640, 430], [1700, 396], [1686, 480], [1630, 550], [1656, 640], [1560, 700], [1540, 800], [1400, 800]]), "#8dbbd9"); spray(c, poly(N), [0, 820], [0, 560], AIR, 1, [1000, 380, 940, 440]);
  // Two long slopes cross. Their edges do the work a line would do.
  const s1: Curve = (k) => path(k, [...HILL, [1990, 1100], [-60, 1100]]);
  flat(c, s1, SNOW); spray(c, s1, [200, 1010], [760, 700], SHADE, 0.95, [0, 580, W, 500]); spray(c, s1, [1900, 960], [1500, 660], SHADE, 0.8, [900, 580, 1020, 500]);
  const s2: Curve = (k) => { k.beginPath(); k.moveTo(-20, 880); k.bezierCurveTo(340, 800, 640, 900, 860, 960); k.bezierCurveTo(1010, 1000, 1130, 930, 1280, 900); k.lineTo(1950, 860); k.lineTo(1950, 1100); k.lineTo(-20, 1100); k.closePath(); };
  flat(c, s2, "#8fbbdd"); spray(c, s2, [800, 1080], [800, 860], ROCK, 0.85, [0, 780, W, 300]);
  c.save(); s1(c); c.clip(); c.strokeStyle = "#9cc3df"; c.lineWidth = 3; for (const o of [0, 9]) { c.beginPath(); c.moveTo(676 + o, 862); c.bezierCurveTo(770 + o, 840, 690 + o, 812, 770 + o, 780); c.stroke(); } c.restore();
  const homes = [[862, 826, 0.8], [930, 836, 1], [1140, 792, 0.7], [1094, 806, 0.86]], woods = [[1008, 822, 74], [838, 836, 82], [1070, 818, 62], [1200, 790, 60], [664, 846, 70], [635, 856, 96], [590, 846, 74], [806, 1000, 240], [1160, 975, 170], [1632, 850, 214], [1588, 856, 140]];
  for (const [x, y, k] of homes) chalet(c, x, y, k);
  for (const [x, y, h] of woods) tree(c, x, y, h);
  // The same houses and trees by themselves, to stand in front of whatever rolls past.
  front = layer(); for (const [x, y, k] of homes) chalet(front, x, y, k); for (const [x, y, h] of woods) tree(front, x, y, h);
  title = layer(560, 240); { const c = title;
  // Lettering: tall poster capitals, single weight.
  for (const [i, t] of ["SNOWBALL", "PARADOX"].entries()) { const size = 60, k = 350 / measure(t, size, 1.9); c.save(); c.translate(46, 108 + i * 86); c.scale(k, 1); c.lineWidth = 12.5; c.lineCap = "butt"; c.lineJoin = "miter"; c.miterLimit = 3; c.strokeStyle = SNOW; for (const st of letters(t, 0, 0, size, 0, 1.9)) { path(c, st, false); c.stroke(); } c.restore(); } }
}
function ground(c: Ctx) {
  const H = room.h;
  // Ground in the foreground: rock wedge, fat snow, blue shade under the lip.
  const cap = (x: number, y: number, w: number, d: number): Curve => (k) => { const n = Math.max(2, Math.round(w / 88)), q = rng(Math.round(x + y)); k.beginPath(); k.moveTo(x - 6, y + 5); k.quadraticCurveTo(x - 5, y, x + 4, y); k.lineTo(x + w - 4, y); k.quadraticCurveTo(x + w + 6, y, x + w + 6, y + 8); let px = x + w + 6; for (let i = n; i > 0; i--) { const nx = x - 6 + ((i - 1) / n) * (w + 12), dd = d * q.in(0.7, 1.25); k.bezierCurveTo(px - 4, y + dd, nx + (px - nx) * 0.45, y + dd * 1.15, nx + (i > 1 ? 8 : 0), y + (i > 1 ? d * 0.5 : 6)); px = nx + (i > 1 ? 8 : 0); } k.closePath(); };
  const under = (x: number, y: number, w: number, d: number) => { c.save(); c.translate(0, 9); flat(c, cap(x, y, w, d), SHADE); c.restore(); flat(c, cap(x, y, w, d), SNOW); };
  for (const f of cliffs) { const b: Pt[] = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, H + 10], [f.x, H + 10]]; flat(c, poly(b), ROCK); const q = rng(f.x + 40); for (let i = 0; i < f.w / 90; i++) { const x = f.x + (i + 0.2) * 90 + q.near(0, 20), y = f.y + q.in(40, 90), h = q.in(130, 330); c.save(); path(c, b); c.clip(); flat(c, poly([[x, y], [x + 62, y + 24], [x + 84, y + h], [x + 26, y + h * 0.8]]), "#476fa6"); flat(c, poly([[x, y], [x + 26, y + h * 0.8], [x + 10, y + h], [x - 18, y + h * 0.5]]), DEEP); c.restore(); } spray(c, poly(b), [0, H], [0, f.y + 40], DEEP, 1, [Math.max(0, f.x), f.y, f.w, H - f.y]); if (!f.ice) under(f.x, f.y, f.w, 34); }
  const slick = (f: { x: number; y: number; w: number }) => { flat(c, poly(rect(f.x - 4, f.y, f.w + 8, 28)), "#c9ecee"); flat(c, poly(rect(f.x - 4, f.y + 20, f.w + 8, 8)), "#7cbfd0"); for (let x = f.x + 16; x < f.x + f.w - 34; x += 47) flat(c, poly([[x, f.y + 18], [x + 18, f.y + 2], [x + 30, f.y + 2], [x + 12, f.y + 18]]), "#ffffff"); };
  for (const f of cliffs) if (f.ice) slick(f);
  for (const f of ledges) { const d = 42 + f.w * 0.09, a = f.x + f.w * 0.42; flat(c, poly([[f.x + 4, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55], [a + f.w * 0.14, f.y + d], [a, f.y + d * 1.1], [f.x + f.w * 0.16, f.y + d * 0.6]]), DEEP); flat(c, poly([[a, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55], [a + f.w * 0.14, f.y + d], [a, f.y + d * 1.1]]), "#4a74ab"); flat(c, poly([[f.x + f.w * 0.7, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55]]), "#7ba3cd"); if (f.ice) slick(f); else under(f.x, f.y, f.w, 23); }
  for (const roof of roofs) { flat(c, poly(rect(roof.x, roof.y - 34, roof.w, 34)), "#c9ecee"); flat(c, poly(rect(roof.x, roof.y - 34, roof.w, 9)), "#7cbfd0"); for (let x = roof.x + 14; x < roof.x + roof.w - 30; x += 44) { flat(c, poly([[x, roof.y - 2], [x + 18, roof.y - 23], [x + 30, roof.y - 23], [x + 12, roof.y - 2]]), "#fff"); flat(c, poly([[x + 8, roof.y - 1], [x + 20, roof.y - 1], [x + 14, roof.y + 11 + ((x * 7) % 9)]]), "#a9dbe2"); } }
}
const say = (c: Ctx, s: string, x: number, y: number, size: number, w: number, color: string, align = 0) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; for (const st of letters(s, x, y, size, align, 1.6)) { path(c, st, false); c.stroke(); } };
function ball(c: Ctx, f: Frame, main: string, dark: string, n: number, edge = n ? SNOW : DEEP) {
  c.save(); c.translate(f.x, f.y); c.fillStyle = edge; c.beginPath(); c.arc(0, 0, R + 3, 0, 7); c.fill(); c.fillStyle = main; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.save(); c.clip();
  c.fillStyle = dark; c.beginPath(); c.arc(0, 0, R + 2, 0, 7); c.arc(8, -8, R + 1, 0, 7, true); c.fill("evenodd");
  if (!n) { c.rotate(f.spin); c.fillStyle = dark; for (const [x, y, k] of [[-7, -9, 2.6], [8, 6, 3], [-9, 8, 2], [6, -10, 1.8]]) { c.beginPath(); c.ellipse(x, y, k * 1.7, k, 0.6, 0, 7); c.fill(); } } c.restore(); if (n) say(c, String(n), 0, 7, 14, 3.2, SNOW, 0.5); c.restore();
}
/** Scarf and goggles in flat tones: colour, its shade, and one slab of light. */
function dressed(c: Ctx, f: Ball, color: string, dark: string, plain: boolean, paint: () => void) {
  if (!f.snug) for (const t of f.tails ?? []) { const p = cloth(t, 8); fill(c, p.map(([x, y]) => [x + 2, y + 4] as Pt), dark); fill(c, p, color); }
  paint(); c.save(); c.translate(f.x, f.y); c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.strokeStyle = dark; c.lineWidth = 8; path(c, collar(f, 2.4), false); c.stroke(); c.strokeStyle = color; path(c, collar(f), false); c.stroke(); c.restore();
  if (plain) { const g = goggles(f), up = f.up ?? 1; fill(c, g.strap, DEEP); fill(c, g.frame, DEEP); fill(c, g.lens, SUN); c.save(); path(c, g.lens); c.clip(); fill(c, rect(-40, up > 0 ? -5 : -20, 80, 25), CORAL); fill(c, g.glint, SNOW); c.restore(); }
  c.restore();
}
const BRICK = "#b93d30", AMBER = "#f0a93a", COBALT = "#3c79bd", NAVY2 = "#275a93";
/** Two flat tones: the light one, and the same shape in shade to the right of a slanted line. */
function twoTone(c: Ctx, p: Pt[], light: string, dark: string, at: number, lean = 8) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4; fill(c, p, light); c.save(); path(c, p); c.clip(); fill(c, [[at + lean, y0], [x1, y0], [x1, y1], [at - lean, y1]], dark); c.restore();
}
const tones = (lane: number | undefined, on: boolean): [string, string] => (on ? [SUN, AMBER] : lane === 2 ? [COBALT, NAVY2] : [CORAL, BRICK]);
/** A broken ring in the owner's colour: a ball belongs here. */
function wanted(c: Ctx, x: number, y: number, color: string, time: number, call: number) {
  const hot = call < 84 && Math.floor(call / 14) % 2 === 0; c.lineCap = "butt"; c.setLineDash([9, 6.36]); c.lineDashOffset = -time * 7;
  for (const [w, col] of [[10, SNOW], [5, hot ? AMBER : color]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, 22, 0, Math.PI * 2); c.stroke(); } c.setLineDash([]);
}
function plate(c: Ctx, p: Scene["plates"][number], time: number) {
  const { x, y, on } = p, [a, b] = tones(p.lane, on), h = on ? 8 : 20; if (!on) wanted(c, x, y - 47, a, time, p.call);
  if (on) for (let i = 0; i < 7; i++) { const t = Math.PI + 0.24 + (i / 6) * (Math.PI - 0.48), q = (r: number, o: number): Pt => [x + Math.cos(t + o) * r * 1.25, y - 6 + Math.sin(t + o) * r]; fill(c, [q(37, -0.09), q(53, -0.05), q(53, 0.05), q(37, 0.09)], SUN); }
  twoTone(c, dome(x, y - 3, 36, h, 12), a, b, x + 13); if (!on) { c.fillStyle = "#fdfbf3cc"; c.beginPath(); c.roundRect(x - 27, y - 18, 24, 5, 2.5); c.fill(); }
  twoTone(c, [[x - 48, y - 5], [x + 48, y - 5], [x + 54, y + 12], [x - 54, y + 12]], ROCK, DEEP, x + 13, 5); fill(c, [[x - 48, y - 5], [x + 48, y - 5], [x + 49.4, y - 1], [x - 49.4, y - 1]], SHADE); for (let i = 0; i < 6; i++) fill(c, chevron(x - 35 + i * 14, y + 5.5, 6, 6, 3), on ? SUN : SNOW);
}
function nestBack(c: Ctx, n: Scene["nests"][number], time: number) { const [a, b] = tones(n.lane, n.on); if (!n.on) wanted(c, n.x, n.y - 36, a, time, 999); twoTone(c, dome(n.x, n.y + 2, 28, n.on ? 7 : 14, 9), a, b, n.x + 9, 4); }
/** The nest is plaited from flat straws in three tones and lined with snow. */
function nestFront(c: Ctx, n: Scene["nests"][number]) {
  const { x, y } = n, [a, b] = tones(n.lane, n.on), body = nestShape(x, y), q = rng(17);
  for (const [dx, dy, t, l, col] of [[-50, -19, -2.55, 17, DEEP], [-52, -14, -3.02, 15, a], [50, -19, -0.58, 17, DEEP], [52, -14, -0.12, 15, b]] as [number, number, number, number, string][]) { const e: Pt = [x + dx + Math.cos(t) * l, y + dy + Math.sin(t) * l], u = Math.sin(t) * 3.4, w = -Math.cos(t) * 3.4; fill(c, [[x + dx + u, y + dy + w], e, [x + dx - u, y + dy - w]], col); }
  fill(c, body, DEEP); c.save(); path(c, body); c.clip();
  for (const [row, t] of [0.24, 0.45, 0.66, 0.87].entries()) for (let u = -0.04 + (row % 2) * 0.08, i = 0; u < 0.98; i++) {
    const l = q.in(0.17, 0.23), p = bowl(x, y, t, 9, Math.max(0, u), Math.min(1, u + l)), up: Pt[] = [], down: Pt[] = []; p.forEach(([px, py], j) => { const k = j / 8, w = 3.5 * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.05)), lean = (k - 0.5) * (row % 2 ? 7 : -7); up.push([px, py + lean - w]); down.unshift([px, py + lean + w]); });
    fill(c, [...up, ...down], (row + i) % 3 === 0 ? (u + l / 2 > 0.62 ? b : a) : (row + i) % 3 === 1 ? ROCK : u + l / 2 > 0.62 ? "#4b86bf" : SHADE); u += l * 0.94;
  }
  c.restore(); c.strokeStyle = SNOW; c.lineWidth = 6; c.lineCap = c.lineJoin = "round"; path(c, bowl(x, y, 0.02, 25, 0.03, 0.97), false); c.stroke();
}
/** Speed strip: a yellow arrow let into the piste, navy chevrons running through it. */
function strip(c: Ctx, b: { x: number; y: number; w: number }, time: number) {
  const p = ribbon(b, 26); fill(c, p.map(([x, y]) => [x + 1, y + 6] as Pt), DEEP); fill(c, p, SUN); c.save(); path(c, p); c.clip(); fill(c, rect(b.x - 2, b.y + 19, b.w + 6, 9), AMBER);
  for (const m of racing(b, time, 27)) if (m.a > 0.1) fill(c, runner(m, b.y + 13, 18), DEEP); c.restore();
  for (const [i, m] of racing(b, time, 46, 330).entries()) { const y = b.y - 9 - ((i * 17) % 26), l = 22 * m.a; fill(c, [[m.x - l, y], [m.x + l, y - 2], [m.x + l + 3, y], [m.x + l, y + 2]], SNOW); }
}
/** Launch pad: shutters closed and cold, or open on a fat yellow coil with a coral lid riding on it. */
function spring(c: Ctx, m: Pad, time: number) {
  const { top, jolt, arrows } = launchPad(m, time), { x, y, on } = m; c.fillStyle = DEEP; c.beginPath(); c.roundRect(x - 48, y + 4, 96, 50, [0, 0, 20, 20]); c.fill();
  if (on) {
    c.fillStyle = "#122c55"; c.beginPath(); c.roundRect(x - 40, y + 4, 80, 43, [0, 0, 14, 14]); c.fill(); const n = 4, foot = y + 43, step = (foot - top - 11) / n; c.lineCap = "round";
    for (let i = 0; i < n; i++) { c.strokeStyle = "#a96a1c"; c.lineWidth = 6; path(c, [[x + 25, foot - i * step - step * 0.55], [x - 25, foot - (i + 1) * step]], false); c.stroke(); } for (let i = 0; i < n; i++) { const a: Pt = [x - 26, foot - i * step], b: Pt = [x + 26, foot - i * step - step * 0.55]; c.strokeStyle = SUN; c.lineWidth = 8; path(c, [a, b], false); c.stroke(); c.strokeStyle = AMBER; c.lineWidth = 3; path(c, [[x + 2, foot - i * step - step * 0.29 + 2.6], [b[0], b[1] + 2.6]], false); c.stroke(); }
  } else { twoTone(c, [[x - 40, y + 4], [x + 40, y + 4], [x + 40, y + 34], [x + 28, y + 47], [x - 28, y + 47], [x - 40, y + 34]], ROCK, "#284a7c", x, 0); for (let i = 0; i < 2; i++) fill(c, [[x - 20, y + 32 + i * 10], [x, y + 17 + i * 10], [x + 20, y + 32 + i * 10], [x + 20, y + 38 + i * 10], [x, y + 23 + i * 10], [x - 20, y + 38 + i * 10]].map(([a, b]) => [a, b - 2] as Pt), SHADE); }
  const t = top - 3 + jolt, [a, b] = on ? [CORAL, BRICK] : [SHADE, "#4b86bf"]; c.fillStyle = on ? "#8a2c22" : DEEP; c.beginPath(); c.roundRect(x - 51, t + 5, 102, 12, 6); c.fill(); c.save(); c.beginPath(); c.roundRect(x - 51, t, 102, 13, 6.5); c.clip(); fill(c, rect(x - 51, t, 102, 13), a); fill(c, [[x + 22, t], [x + 52, t], [x + 52, t + 13], [x + 16, t + 13]], b); fill(c, rect(x - 13, t, 26, 13), SNOW); c.restore();
  for (const q of arrows) { c.globalAlpha = q.a; fill(c, q.p.map(([u, w]) => [u + 2, w + 3] as Pt), DEEP); fill(c, q.p, CORAL); c.globalAlpha = 1; }
}
/** Paper lamps on a line, from a plate to what it switches on. */
function lamps(c: Ctx, g: Scene["garlands"][number]) {
  c.lineJoin = "round"; for (const [w, col] of [[5, DEEP], [2.4, SNOW]] as const) { c.strokeStyle = col; c.lineWidth = w; path(c, g.wire, false); c.stroke(); }
  for (const b of g.bulbs) { const lit = g.lit(b.u), on = lit > 0.4, y = b.y + 8; if (on) for (let i = 0; i < 5; i++) { const t = 0.32 + i * 0.627, q = (r: number, o: number): Pt => [b.x + Math.cos(t + o) * r, y + Math.sin(t + o) * r]; fill(c, [q(10.4, -0.13), q(15, -0.07), q(15, 0.07), q(10.4, 0.13)], SUN); } c.fillStyle = on ? SUN : SHADE; c.beginPath(); c.arc(b.x, y, 7.4, 0, 7); c.fill(); c.fillStyle = on ? AMBER : "#4b86bf"; c.beginPath(); c.arc(b.x, y, 7.4, -1.1, 2.0); c.fill(); fill(c, rect(b.x - 3.4, y - 10, 6.8, 4), SNOW); }
}
function draw(c: Ctx, v: View) {
  const s = scene(v), P = (p: Pt[], col: string) => fill(c, p, col);
  memo(c, "poster", 0, FULL, (c) => { put(c, base); if (room.title) put(c, title, 0, 0, 560, 240); });
  for (const b of hillside(v.time, (x) => heightOn(HILL, x) + 3, s.hero)) { c.save(); c.globalAlpha = b.dim; sized(c, b, () => ball(c, b, SNOW, SHADE, 0, "#7fabd4")); c.restore(); }
  memo(c, "poster-front", 0, [540, 580, 1190, 440], (c) => put(c, front));
  // The sun is the clock: ten rays, one sets every second.
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + 0.314, left = Math.max(0, Math.min(1, i + 1 - v.clock / 60)), r0 = SUNAT.r + 14, r1 = r0 + 8 + 48 * left, w = 0.17; if (left > 0) P([[SUNAT.x + Math.cos(a - w) * r0, SUNAT.y + Math.sin(a - w) * r0], [SUNAT.x + Math.cos(a - w * 0.62) * r1, SUNAT.y + Math.sin(a - w * 0.62) * r1], [SUNAT.x + Math.cos(a + w * 0.62) * r1, SUNAT.y + Math.sin(a + w * 0.62) * r1], [SUNAT.x + Math.cos(a + w) * r0, SUNAT.y + Math.sin(a + w) * r0]], SUN); }
  c.fillStyle = SUN; c.beginPath(); c.arc(SUNAT.x, SUNAT.y, SUNAT.r, 0, 7); c.fill(); if (!v.menu) say(c, (Math.max(0, 600 - v.clock) / 60).toFixed(1), SUNAT.x, SUNAT.y + 19, 38, 8, CORAL, 0.5);
  c.save(); c.scale(room.z, room.z); memo(c, "poster-ground", 0, ALL, ground);
  // Echo routes are ski tracks: two thin parallel lines.
  if (!v.close) memo(c, "poster-routes", takes(v), routes(v), (c) => {
  v.loop.tracks.forEach((t, i) => { c.strokeStyle = GUESTS[i % 5]; c.lineWidth = 2; for (const o of [-3, 3]) { c.beginPath(); for (let j = 0; j < t.length; j += 3) { const a = t[j]; if (j) c.lineTo(a.x + o * 0.7, a.y + o); else c.moveTo(a.x + o * 0.7, a.y + o); } c.stroke(); } });
  });
  for (const w of s.winds) { if (w.on) { c.lineCap = "round"; const tall = w.y - w.top; for (let i = 0; i < 5; i++) { const y = w.y - 14 - ((v.time * 260 + i * 66) % tall), x = w.x - 53 + i * 27, l = Math.min(64, w.y - y); c.strokeStyle = SNOW; c.lineWidth = i % 2 ? 9 : 6; c.beginPath(); c.moveTo(x, y + l); c.bezierCurveTo(x + 15, y + l * 0.6, x - 15, y + l * 0.35, x, y); c.stroke(); } } P(rect(w.x - 67, w.y - 14, 134, 15), DEEP); for (let i = 0; i < 6; i++) P(rect(w.x - 57 + i * 21, w.y - 10, 12, 6), w.on ? SUN : ROCK); }
  for (const g of s.garlands) lamps(c, g);
  for (const b of s.belts) strip(c, b, v.time);
  for (const m of s.springs) spring(c, m, v.time);
  // Cable car.
  for (const t of s.trams) { const { mid, cy } = t; c.strokeStyle = DEEP; c.lineWidth = 3.4; path(c, t.cable, false); c.stroke(); c.lineWidth = 6; path(c, [[mid, cy], [mid - 6, cy + 42], [t.x + 30, t.y]], false); c.stroke(); path(c, [[mid - 6, cy + 42], [t.x + 160, t.y]], false); c.stroke(); P([[mid - 26, cy - 6], [mid + 26, cy - 23], [mid + 26, cy - 9], [mid - 26, cy + 8]], CORAL); P([[t.x, t.y], [t.x + 190, t.y], [t.x + 180, t.y + 42], [t.x + 168, t.y + 48], [t.x + 22, t.y + 48], [t.x + 10, t.y + 42]], CORAL); P([[t.x, t.y], [t.x + 70, t.y], [t.x + 52, t.y + 48], [t.x + 22, t.y + 48], [t.x + 10, t.y + 42]], "#b93d30"); P(rect(t.x + 6, t.y + 13, 178, 6), SUN); P(rect(t.x - 3, t.y - 1, 196, 7), DEEP); }
  for (const l of s.lifts) { const m = l.x + l.w / 2; c.strokeStyle = DEEP; c.lineWidth = 3; for (const x of [l.x + 10, l.x + l.w - 10]) { path(c, [[x, l.head], [x, l.y]], false); c.stroke(); } P(rect(l.x, l.y, l.w, 22), l.on ? CORAL : DEEP); P(rect(l.x, l.y, l.w, 6), l.on ? SUN : SHADE); P([[m - 13, l.y + 19], [m, l.y + 9], [m + 13, l.y + 19]], SNOW); }
  for (const b of s.planks) if (b.on) { P(rect(b.x, b.y, b.w, 16), b.i % 2 ? CORAL : SUN); P(rect(b.x, b.y + 12, b.w, 5), "#b93d30"); } else P(rect(b.x + 5, b.y + 3, 10, 5), DEEP);
  for (const d of s.doors) { const [col, dk] = d.blue ? ["#3c79bd", DEEP] : [CORAL, "#b93d30"]; const a = (w: number, h: number): Pt[] => [[d.x - w, d.y], ...ring(d.x, d.y - h + w, w, w, 24, Math.PI, Math.PI * 2), [d.x + w, d.y]]; P(a(41, 112), DEEP); P(a(30, 97), d.open ? SUN : col); if (!d.open) P([[d.x - 30, d.y], [d.x - 30, d.y - 67], [d.x - 21, d.y - 88], [d.x, d.y - 60], [d.x, d.y]], dk); else P([[d.x - 30, d.y], [d.x + 30, d.y], [d.x + 58, d.y + 12], [d.x - 58, d.y + 12]], "#ffe9ac"); c.fillStyle = SNOW; c.beginPath(); c.arc(d.x, d.y - 78, 17, 0, 7); c.fill(); c.strokeStyle = DEEP; c.lineWidth = 4; c.lineCap = "butt"; path(c, [[d.x, d.y - 90], [d.x, d.y - 78], [d.x + 8, d.y - 73]], false); c.stroke(); }
  for (const p of s.plates) plate(c, p, v.time);
  for (const n of s.nests) nestBack(c, n, v.time);
  for (const t of s.stars) { for (let y = t.high + 26; y < t.low - 28; y += 11) if (Math.abs(y - t.y) > 40) P(rect(t.x - 2, y, 4, 5), (y < t.y ? t.highOn : t.lowOn) ? SUN : DEEP); if (!t.lowOn) wanted(c, t.x, t.low, CORAL, v.time, 999); if (!t.highOn) wanted(c, t.x, t.high, CORAL, v.time, 999); const st = starShape(t.x, t.y + 2, t.on ? 41 : 35, 5, 0.44); halves(c, t, (lit) => { P(st, lit ? SUN : DEEP); for (let i = 0; i < 5; i++) P([[t.x, t.y + 2], st[i * 2], st[i * 2 + 1]], lit ? "#f0a93a" : ROCK); }); }
  for (const g of s.cogs) { P(rect(g.x - 4, g.y - 46, 8, 46), DEEP); P(gear(g.x, g.y - 62, 30, 9, g.on ? v.time * 1.6 : 0.2), g.on ? SUN : DEEP); c.fillStyle = g.on ? CORAL : SHADE; c.beginPath(); c.arc(g.x, g.y - 62, 11, 0, 7); c.fill(); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; P(rect(b.x + 33, b.y - 116, 8, 116), DEEP); P(rect(b.x - 10, b.y - 116, 50, 7), DEEP); c.save(); c.translate(b.x, b.y - 110); c.rotate(a); c.fillStyle = CORAL; c.beginPath(); c.arc(0, 53, 7, 0, 7); c.fill(); const half = (k: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(k * 22, 4, k * 15, 34, k * 29, 48); c.lineTo(0, 48); c.fill(); }; half(-1, b.on ? "#f0a93a" : "#d98f2e"); half(1, SUN); c.restore(); }
  for (const g of s.glass) if (!g.broken) { P([[g.x - 13, g.bottom], [g.x - 13, g.top + 24], [g.x, g.top], [g.x, g.bottom]], "#7cc4d4"); P([[g.x, g.bottom], [g.x, g.top], [g.x + 13, g.top + 24], [g.x + 13, g.bottom]], "#d6f3f2"); for (let y = g.top + 46; y < g.bottom - 24; y += 38) P([[g.x + 5, y], [g.x - 6, y + 10], [g.x + 5, y + 20]], CORAL); } else { const z = rng(6); for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 5, g.top + z.in(10, 200) + a * a * 0.12); P(starShape(x, y, z.in(7, 14), 3, 0.5, z() * 6 + a * 0.04), i % 2 ? "#7cc4d4" : "#d6f3f2"); } }
  for (const b of s.thorns) { if (b.rail) for (let y = b.rail[0][1]; y < b.rail[1][1]; y += 14) P(rect(b.x - 2, y, 4, 7), SNOW); adrift(c, b, () => { for (const p of spikes(b)) { c.strokeStyle = SNOW; c.lineWidth = 6; c.lineJoin = "round"; path(c, p); c.stroke(); P(p, "#d3302a"); c.save(); path(c, p); c.clip(); const m = p.length > 3 ? b.x : p[1][0]; P(rect(m - 60, b.top - 40, 60, b.bottom - b.top + 80), "#9c2226"); c.restore(); } }); }
  for (const h of s.halos) { P(rect(h.x - 2, h.head, 4, h.y - h.head - 26), DEEP); if (h.pinned) { c.lineWidth = 11; c.strokeStyle = CORAL; c.beginPath(); c.arc(h.x, h.y, 25, 0, 7); c.stroke(); c.strokeStyle = SNOW; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(h.x, h.y, 25, i * 1.571 + 0.5, i * 1.571 + 1.07); c.stroke(); } } else { c.lineCap = "butt"; for (const [w, col] of [[h.near ? 10 : 8, DEEP], [h.near ? 6 : 4, h.near ? SUN : SNOW]] as const) { c.strokeStyle = col; c.lineWidth = w; const e = w > 7 ? 0.015 : 0; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; c.beginPath(); c.arc(h.x, h.y, 112, a - e, a + 0.22 + e); c.stroke(); } } } }
  for (const f of s.balls) if (f.rope) { c.strokeStyle = DEEP; c.lineWidth = 5; path(c, [[f.rope.x, f.rope.y + 24], [f.x, f.y]], false); c.stroke(); }
  for (const f of s.shelves) { P([[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w - 16, f.y + 22], [f.x + 16, f.y + 22]], "#7cc4d4"); P([[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w - 7, f.y + 9], [f.x + 7, f.y + 9]], SNOW); }
  for (const f of s.balls) if (f.rush > 0.05) for (let i = -2; i < 3; i++) { const y = f.y + i * 8, x = f.x - f.go * 14, l = (92 - Math.abs(i) * 18) * f.rush; P([[x, y - 2.6], [x, y + 2.6], [x - f.go * l, y]], SNOW); }
  v.under?.(c);
  s.blues.forEach((f) => sized(c, f, () => ball(c, f, "#a9cbe6", "#7faed4", 0))); s.echoes.forEach((f, i) => sized(c, f, () => { const d = ["#c77c20", "#3d8c82", "#c5647a", "#6b62ab", "#8ea13a"][i % 5]; dressed(c, f, GUESTS[i % 5], d, !!v.close, () => ball(c, f, SNOW, "#a9cbe6", 0)); if (!v.close) { c.fillStyle = d; c.beginPath(); c.arc(f.x, f.y - 3, 10, 0, 7); c.fill(); say(c, String(i + 1), f.x, f.y + 2.5, 12, 2.8, SNOW, 0.5); } }));
  c.fillStyle = "#fff"; for (const [x, y, z] of powder(v)) { c.beginPath(); c.arc(x, y, z * 1.2, 0, 7); c.fill(); }
  if (s.twin) { const f = s.twin; sized(c, f, () => dressed(c, f, SUN, "#d2982f", true, () => ball(c, f, "#3c79bd", DEEP, 0))); } sized(c, s.hero, () => dressed(c, s.hero, CORAL, "#b93d30", true, () => ball(c, s.hero, SNOW, SHADE, 0)));
  for (const n of s.nests) nestFront(c, n);
  c.restore();
  c.fillStyle = SNOW; const z = rng(5); for (let i = 0; i < 40; i++) { const x = (z() * W + Math.sin(v.time * 0.8 + i) * 18) % W, y = (z() * H + v.time * z.in(24, 48)) % H; c.beginPath(); c.arc(x, y, z.in(1.8, 4), 0, 7); c.fill(); }
  // Imprint band.
  if (!v.menu) memo(c, "poster-foot", footing(v), FOOT, (c) => {
    const P = (p: Pt[], col: string) => fill(c, p, col);
  P(rect(0, 1034, W, 46), CORAL); const cw = measure(v.caption, 23, 1.6) + 64; P(rect(W / 2 - cw / 2, 990, cw, 45), CORAL); say(c, v.caption, W / 2, 1023, 23, 4.2, SNOW, 0.5);
  let total = 0; const size = 16, cell = room.keys.map(([k, n]) => { const a = measure(k, size, 1.6) + 22, at = total; total += a + measure(n, size, 1.6) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; room.keys.forEach(([k, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; P(rect(x, 1043, cell[i].a, 27), on ? SUN : SNOW); say(c, k, x + cell[i].a / 2, 1064.5, size, 3.3, on ? "#8a2c22" : CORAL, 0.5); say(c, n, x + cell[i].a + 8, 1064.5, size, 3, SNOW); });
  });
  memo(c, "poster-tooth", 0, FULL, (c) => c.drawImage(tooth, 0, 0, W, H));
}
const ui: Ui = {
  dot: CORAL,
  snow(c, p) { fill(c, p.map(([x, y]) => [x + 3, y + 5] as Pt), SHADE); fill(c, p, SNOW); },
  ray(c, p, a) { c.globalAlpha *= Math.min(1, a * 1.4); fill(c, p, SUN); },
  card(c, [x, y, w, h]) { fill(c, rect(x - 10, y - 10, w + 20, h + 20), SNOW); fill(c, rect(x, y, w, h), DEEP); },
  key(c, [x, y, w, h], on) { fill(c, rect(x, y, w, h), on ? SUN : SNOW); },
  text: (c, s, x, y, size, align, on) => say(c, s, x, y, size, size * 0.19, on === "card" ? SNOW : on === "lit" ? "#8a2c22" : DEEP, align),
};
export const poster: Style = { id: "ski-poster", name: "Ski poster", ui, load, draw };
