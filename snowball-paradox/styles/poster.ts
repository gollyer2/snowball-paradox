// Ski poster. Flat litho colour, morning sun, sprayed grain instead of gradients, not one outline.
import { W, H, R, rng, layer, put, fill, path, rect, ring, gear, starShape, noise, scene, memo, takes, footing, FULL, FOOT, cliffs, ledges, roof, keyList, SCALE, type Ctx, type Pt, type Style, type View, type Frame } from "./kit.ts";
import { letters, measure } from "./lettering.ts";
const SNOW = "#fdfbf3", SHADE = "#6fa3d0", DEEP = "#1c3f74", SKY = "#2e7cb6", AIR = "#a9d8d8", CORAL = "#ea5b3f", SUN = "#ffd25a", PINE = "#1b5a5c", PEACH = "#f9c6a6", ROCK = "#33568c";
const GUESTS = ["#f2a63b", "#5bb0a4", "#e88a9a", "#8f86c9", "#b7c95a"];
const SUNAT = { x: 1512, y: 186, r: 74 };
let base: Ctx, tooth: HTMLCanvasElement;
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
  const s1: Curve = (k) => { k.beginPath(); k.moveTo(-20, 690); k.bezierCurveTo(260, 640, 420, 806, 700, 820); k.bezierCurveTo(960, 832, 1090, 740, 1300, 742); k.bezierCurveTo(1520, 744, 1700, 640, 1950, 590); k.lineTo(1950, 1100); k.lineTo(-20, 1100); k.closePath(); };
  flat(c, s1, SNOW); spray(c, s1, [200, 1010], [760, 700], SHADE, 0.95, [0, 580, W, 500]); spray(c, s1, [1900, 960], [1500, 660], SHADE, 0.8, [900, 580, 1020, 500]);
  const s2: Curve = (k) => { k.beginPath(); k.moveTo(-20, 880); k.bezierCurveTo(340, 800, 640, 900, 860, 960); k.bezierCurveTo(1010, 1000, 1130, 930, 1280, 900); k.lineTo(1950, 860); k.lineTo(1950, 1100); k.lineTo(-20, 1100); k.closePath(); };
  flat(c, s2, "#8fbbdd"); spray(c, s2, [800, 1080], [800, 860], ROCK, 0.85, [0, 780, W, 300]);
  c.strokeStyle = "#9cc3df"; c.lineWidth = 3; for (const o of [0, 9]) { c.beginPath(); c.moveTo(690 + o, 846); c.bezierCurveTo(780 + o, 826, 720 + o, 800, 830 + o, 786); c.bezierCurveTo(930 + o, 770, 850 + o, 742, 890 + o, 716); c.stroke(); }
  for (const [x, y, k] of [[862, 826, 0.8], [930, 836, 1], [1140, 792, 0.7], [1094, 806, 0.86]]) chalet(c, x, y, k);
  for (const [x, y, h] of [[1008, 822, 74], [838, 836, 82], [1070, 818, 62], [1200, 790, 60], [664, 846, 70], [635, 856, 96], [590, 846, 74]]) tree(c, x, y, h);
  for (const [x, y, h] of [[806, 1000, 240], [1160, 975, 170], [1632, 850, 214], [1588, 856, 140]]) tree(c, x, y, h);
  // Ground in the foreground: rock wedge, fat snow, blue shade under the lip.
  const cap = (x: number, y: number, w: number, d: number): Curve => (k) => { const n = Math.max(2, Math.round(w / 88)), q = rng(Math.round(x + y)); k.beginPath(); k.moveTo(x - 6, y + 5); k.quadraticCurveTo(x - 5, y, x + 4, y); k.lineTo(x + w - 4, y); k.quadraticCurveTo(x + w + 6, y, x + w + 6, y + 8); let px = x + w + 6; for (let i = n; i > 0; i--) { const nx = x - 6 + ((i - 1) / n) * (w + 12), dd = d * q.in(0.7, 1.25); k.bezierCurveTo(px - 4, y + dd, nx + (px - nx) * 0.45, y + dd * 1.15, nx + (i > 1 ? 8 : 0), y + (i > 1 ? d * 0.5 : 6)); px = nx + (i > 1 ? 8 : 0); } k.closePath(); };
  const under = (x: number, y: number, w: number, d: number) => { c.save(); c.translate(0, 9); flat(c, cap(x, y, w, d), SHADE); c.restore(); flat(c, cap(x, y, w, d), SNOW); };
  for (const f of cliffs) { const b: Pt[] = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, H + 10], [f.x, H + 10]]; flat(c, poly(b), ROCK); const q = rng(f.x + 40); for (let i = 0; i < f.w / 90; i++) { const x = f.x + (i + 0.2) * 90 + q.near(0, 20), y = f.y + q.in(40, 90), h = q.in(130, 330); c.save(); path(c, b); c.clip(); flat(c, poly([[x, y], [x + 62, y + 24], [x + 84, y + h], [x + 26, y + h * 0.8]]), "#476fa6"); flat(c, poly([[x, y], [x + 26, y + h * 0.8], [x + 10, y + h], [x - 18, y + h * 0.5]]), DEEP); c.restore(); } spray(c, poly(b), [0, H], [0, f.y + 40], DEEP, 1, [Math.max(0, f.x), f.y, f.w, H - f.y]); if (f.y !== 860) under(f.x, f.y, f.w, 34); }
  flat(c, poly(rect(1202, 860, 352, 28)), "#c9ecee"); flat(c, poly(rect(1202, 880, 352, 8)), "#7cbfd0"); for (let i = 0; i < 7; i++) flat(c, poly([[1222 + i * 47, 878], [1240 + i * 47, 862], [1252 + i * 47, 862], [1234 + i * 47, 878]]), "#ffffff");
  for (const f of ledges) { const d = 42 + f.w * 0.09, a = f.x + f.w * 0.42; flat(c, poly([[f.x + 4, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55], [a + f.w * 0.14, f.y + d], [a, f.y + d * 1.1], [f.x + f.w * 0.16, f.y + d * 0.6]]), DEEP); flat(c, poly([[a, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55], [a + f.w * 0.14, f.y + d], [a, f.y + d * 1.1]]), "#4a74ab"); flat(c, poly([[f.x + f.w * 0.7, f.y + 6], [f.x + f.w - 4, f.y + 6], [f.x + f.w * 0.82, f.y + d * 0.55]]), "#7ba3cd"); under(f.x, f.y, f.w, 23); }
  flat(c, poly(rect(roof.x, roof.y - 34, roof.w, 34)), "#c9ecee"); flat(c, poly(rect(roof.x, roof.y - 34, roof.w, 9)), "#7cbfd0"); for (let x = roof.x + 14; x < roof.x + roof.w - 30; x += 44) { flat(c, poly([[x, roof.y - 2], [x + 18, roof.y - 23], [x + 30, roof.y - 23], [x + 12, roof.y - 2]]), "#fff"); flat(c, poly([[x + 8, roof.y - 1], [x + 20, roof.y - 1], [x + 14, roof.y + 11 + ((x * 7) % 9)]]), "#a9dbe2"); }
  // Lettering: tall poster capitals, single weight.
  for (const [i, t] of ["SNOWBALL", "PARADOX"].entries()) { const size = i ? 60 : 60, k = 350 / measure(t, size, 1.9); c.save(); c.translate(46, 108 + i * 86); c.scale(k, 1); c.lineWidth = 12.5; c.lineCap = "butt"; c.lineJoin = "miter"; c.miterLimit = 3; c.strokeStyle = SNOW; for (const st of letters(t, 0, 0, size, 0, 1.9)) { path(c, st, false); c.stroke(); } c.restore(); }
}
const say = (c: Ctx, s: string, x: number, y: number, size: number, w: number, color: string, align = 0) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; for (const st of letters(s, x, y, size, align, 1.6)) { path(c, st, false); c.stroke(); } };
function ball(c: Ctx, f: Frame, main: string, dark: string, n: number) {
  c.save(); c.translate(f.x, f.y); c.fillStyle = n ? SNOW : DEEP; c.beginPath(); c.arc(0, 0, R + 3, 0, 7); c.fill(); c.fillStyle = main; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.save(); c.clip();
  c.fillStyle = dark; c.beginPath(); c.arc(0, 0, R + 2, 0, 7); c.arc(8, -8, R + 1, 0, 7, true); c.fill("evenodd");
  if (!n) { c.rotate(f.spin); c.fillStyle = dark; for (const [x, y, k] of [[-7, -9, 2.6]]) { c.beginPath(); c.ellipse(x, y, k * 1.7, k, 0.6, 0, 7); c.fill(); } } c.restore(); if (n) say(c, String(n), 0, 7, 14, 3.2, SNOW, 0.5); c.restore();
}
/** The scarf is the last third of a second of movement, so it always tells the truth about speed. */
function scarf(c: Ctx, trail: { x: number; y: number }[], color: string, dark: string, time: number) {
  const p: Pt[] = [], f = trail[0]; let x = f.x, y = f.y + 2; p.push([x, y]); for (let i = 1; i < 12; i++) { const a = trail[Math.min(trail.length - 1, i * 2)], dx = a.x - x, dy = a.y + 2 - y, d = Math.hypot(dx, dy), step = 6.5; const ux = d > 3 ? dx / d : -0.75, uy = d > 3 ? dy / d : 0.42; x += ux * step - uy * Math.sin(time * 9 - i * 0.8) * (0.4 + i * 0.12); y += uy * step + ux * Math.sin(time * 9 - i * 0.8) * (0.4 + i * 0.12); p.push([x, y]); }
  c.lineCap = "butt"; c.lineJoin = "round"; c.strokeStyle = dark; c.lineWidth = 9; path(c, p.map(([a, b]) => [a + 1.5, b + 3] as Pt), false); c.stroke(); c.strokeStyle = color; path(c, p, false); c.stroke();
}
const band = (c: Ctx, f: Frame, color: string) => { c.save(); c.beginPath(); c.arc(f.x, f.y, R, 0, 7); c.clip(); c.strokeStyle = color; c.lineWidth = 8; c.beginPath(); c.arc(f.x, f.y - 23, 28, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); };
function draw(c: Ctx, v: View) {
  const s = scene(v), P = (p: Pt[], col: string) => fill(c, p, col);
  memo(c, "poster", 0, FULL, (c) => put(c, base));
  // The sun is the clock: ten rays, one sets every second.
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2 + 0.314, left = Math.max(0, Math.min(1, i + 1 - v.tick / 60)), r0 = SUNAT.r + 14, r1 = r0 + 8 + 48 * left, w = 0.17; if (left > 0) P([[SUNAT.x + Math.cos(a - w) * r0, SUNAT.y + Math.sin(a - w) * r0], [SUNAT.x + Math.cos(a - w * 0.62) * r1, SUNAT.y + Math.sin(a - w * 0.62) * r1], [SUNAT.x + Math.cos(a + w * 0.62) * r1, SUNAT.y + Math.sin(a + w * 0.62) * r1], [SUNAT.x + Math.cos(a + w) * r0, SUNAT.y + Math.sin(a + w) * r0]], SUN); }
  c.fillStyle = SUN; c.beginPath(); c.arc(SUNAT.x, SUNAT.y, SUNAT.r, 0, 7); c.fill(); say(c, (Math.max(0, 600 - v.tick) / 60).toFixed(1), SUNAT.x, SUNAT.y + 19, 38, 8, CORAL, 0.5);
  // Echo routes are ski tracks: two thin parallel lines.
  memo(c, "poster-routes", takes(v), FULL, (c) => {
  v.loop.tracks.forEach((t, i) => { c.strokeStyle = GUESTS[i % 5]; c.lineWidth = 2; for (const o of [-3, 3]) { c.beginPath(); for (let j = 0; j < 601; j += 3) { const a = t[j]; if (j) c.lineTo(a.x + o * 0.7, a.y + o); else c.moveTo(a.x + o * 0.7, a.y + o); } c.stroke(); } });
  });
  if (s.wind.on) { c.lineCap = "round"; for (let i = 0; i < 5; i++) { const y = 676 - ((v.time * 260 + i * 66) % 300), x = 1800 + i * 27, l = Math.min(64, 690 - y); c.strokeStyle = SNOW; c.lineWidth = i % 2 ? 9 : 6; c.beginPath(); c.moveTo(x, y + l); c.bezierCurveTo(x + 15, y + l * 0.6, x - 15, y + l * 0.35, x, y); c.stroke(); } } P(rect(1786, 676, 134, 15), DEEP); for (let i = 0; i < 6; i++) P(rect(1796 + i * 21, 680, 12, 6), s.wind.on ? SUN : ROCK);
  P(rect(480, 938, 130, 32), DEEP); P(rect(480, 938, 130, 8), CORAL); for (let i = 0; i < 6; i++) { const x = 482 + ((i * 24 + v.time * 82) % 118); P([[x, 950], [x + 6, 950], [x + 12, 957], [x + 6, 964], [x, 964], [x + 6, 957]], SNOW); }
  for (const [m, y] of [[s.spring, 940], [s.kicker, 690]] as const) { const h = m.on ? 32 + 26 * Math.exp(-m.hit / 6) * Math.cos(m.hit * 0.7) : 13; P(rect(m.x - 34, y - 1, 68, 46), DEEP); c.lineWidth = 7; c.lineJoin = "round"; c.strokeStyle = m.on ? SUN : SHADE; path(c, Array.from({ length: 6 }, (_, i) => [m.x + (i % 2 ? 19 : -19), y + 42 - (i / 5) * h] as Pt), false); c.stroke(); P([[m.x - 35, y + 42 - h], [m.x - 29, y + 31 - h], [m.x + 29, y + 31 - h], [m.x + 35, y + 42 - h]], m.on ? CORAL : ROCK); }
  // Cable car.
  const t = s.tram, mid = t.x + 95, cy = 800 - ((mid - 760) * 148) / 450; c.strokeStyle = DEEP; c.lineWidth = 3.4; path(c, [[720, 813], [1290, 626]], false); c.stroke(); c.lineWidth = 6; path(c, [[mid, cy], [mid - 6, cy + 42], [t.x + 30, t.y]], false); c.stroke(); path(c, [[mid - 6, cy + 42], [t.x + 160, t.y]], false); c.stroke(); P([[mid - 26, cy - 6], [mid + 26, cy - 23], [mid + 26, cy - 9], [mid - 26, cy + 8]], CORAL); P([[t.x, t.y], [t.x + 190, t.y], [t.x + 180, t.y + 42], [t.x + 168, t.y + 48], [t.x + 22, t.y + 48], [t.x + 10, t.y + 42]], CORAL); P([[t.x, t.y], [t.x + 70, t.y], [t.x + 52, t.y + 48], [t.x + 22, t.y + 48], [t.x + 10, t.y + 42]], "#b93d30"); P(rect(t.x + 6, t.y + 13, 178, 6), SUN); P(rect(t.x - 3, t.y - 1, 196, 7), DEEP);
  const l = s.lift; c.strokeStyle = DEEP; c.lineWidth = 3; for (const x of [l.x + 10, l.x + l.w - 10]) { path(c, [[x, 480], [x, l.y]], false); c.stroke(); } P(rect(l.x, l.y, l.w, 22), l.on ? CORAL : DEEP); P(rect(l.x, l.y, l.w, 6), l.on ? SUN : SHADE); P([[1614, l.y + 19], [1627, l.y + 9], [1640, l.y + 19]], SNOW);
  for (let i = 0; i < 7; i++) { const x = 1238 + i * 23.2; if (s.bridge.on) { P(rect(x, 460, 20, 16), i % 2 ? CORAL : SUN); P(rect(x, 472, 20, 5), "#b93d30"); } else P(rect(x + 5, 463, 10, 5), DEEP); }
  for (const [d, col, dk] of [[s.door, CORAL, "#b93d30"], [s.blueDoor, "#3c79bd", DEEP]] as const) { const a = (w: number, h: number): Pt[] => [[d.x - w, d.y], ...ring(d.x, d.y - h + w, w, w, 24, Math.PI, Math.PI * 2), [d.x + w, d.y]]; P(a(41, 112), DEEP); P(a(30, 97), d.open ? SUN : col); if (!d.open) P([[d.x - 30, d.y], [d.x - 30, d.y - 67], [d.x - 21, d.y - 88], [d.x, d.y - 60], [d.x, d.y]], dk); else P([[d.x - 30, d.y], [d.x + 30, d.y], [d.x + 58, d.y + 12], [d.x - 58, d.y + 12]], "#ffe9ac"); c.fillStyle = SNOW; c.beginPath(); c.arc(d.x, d.y - 78, 17, 0, 7); c.fill(); c.strokeStyle = DEEP; c.lineWidth = 4; c.lineCap = "butt"; path(c, [[d.x, d.y - 90], [d.x, d.y - 78], [d.x + 8, d.y - 73]], false); c.stroke(); }
  const p = s.plate; P(rect(p.x - 46, p.y - (p.on ? 5 : 12), 92, p.on ? 8 : 15), p.on ? SUN : CORAL); P(rect(p.x - 46, p.y - (p.on ? 0 : 3), 92, 6), "#b93d30");
  for (const n of [s.nest, s.blueNest]) { c.fillStyle = "#8a5a3c"; c.beginPath(); c.ellipse(n.x, n.y - 5, 54, 22, 0, 0, Math.PI); c.fill(); c.fillStyle = n.on ? SUN : "#c98d5a"; c.beginPath(); c.ellipse(n.x, n.y - 5, 54, 8, 0, 0, 7); c.fill(); c.strokeStyle = "#633f30"; c.lineWidth = 3; for (let i = -2; i < 3; i++) { path(c, [[n.x + i * 18 - 8, n.y + 3], [n.x + i * 15 + 6, n.y + 13 - Math.abs(i) * 4]], false); c.stroke(); } }
  for (let i = 0; i < 4; i++) for (const y of [742 + i * 11, 866 + i * 10]) P(rect(108, y, 4, 5), s.star.on ? SUN : DEEP); const st = starShape(110, 822, s.star.on ? 41 : 32, 5, 0.44); P(st, s.star.on ? SUN : DEEP); for (let i = 0; i < 5; i++) P([[110, 822], st[i * 2], st[i * 2 + 1]], s.star.on ? "#f0a93a" : ROCK);
  for (const g of s.cogs) { P(rect(g.x - 4, g.y - 46, 8, 46), DEEP); P(gear(g.x, g.y - 62, 30, 9, g.on ? v.time * 1.6 : 0.2), g.on ? SUN : DEEP); c.fillStyle = g.on ? CORAL : SHADE; c.beginPath(); c.arc(g.x, g.y - 62, 11, 0, 7); c.fill(); }
  for (const b of s.bells) { const a = b.age < 80 ? Math.sin(b.age * 0.32) * 0.5 * Math.exp(-b.age / 38) : 0; P(rect(b.x + 33, b.y - 116, 8, 116), DEEP); P(rect(b.x - 10, b.y - 116, 50, 7), DEEP); c.save(); c.translate(b.x, b.y - 110); c.rotate(a); c.fillStyle = CORAL; c.beginPath(); c.arc(0, 53, 7, 0, 7); c.fill(); const half = (k: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(k * 22, 4, k * 15, 34, k * 29, 48); c.lineTo(0, 48); c.fill(); }; half(-1, b.on ? "#f0a93a" : "#d98f2e"); half(1, SUN); c.restore(); }
  const g = s.glass; if (!g.broken) { P([[g.x - 13, g.bottom], [g.x - 13, g.top + 24], [g.x, g.top], [g.x, g.bottom]], "#7cc4d4"); P([[g.x, g.bottom], [g.x, g.top], [g.x + 13, g.top + 24], [g.x + 13, g.bottom]], "#d6f3f2"); for (let i = 0; i < 4; i++) P([[g.x + 5, g.top + 46 + i * 38], [g.x - 6, g.top + 56 + i * 38], [g.x + 5, g.top + 66 + i * 38]], CORAL); } else { const z = rng(6); for (let i = 0; i < 12; i++) { const a = Math.min(g.age, 44), x = g.x - z.in(0, 7) * a * 0.45, y = Math.min(g.bottom - 5, g.top + z.in(10, 200) + a * a * 0.12); P(starShape(x, y, z.in(7, 14), 3, 0.5, z() * 6 + a * 0.04), i % 2 ? "#7cc4d4" : "#d6f3f2"); } }
  for (let i = -1; i < 2; i++) { const x = s.thorn.x + i * 17, h = i ? 42 : 58; P([[x - 10, 861], [x, 861 - h], [x, 861]], "#b93d30"); P([[x, 861], [x, 861 - h], [x + 10, 861]], CORAL); }
  const h = s.halo; P(rect(h.x - 2, 272, 4, h.y - 300), DEEP); if (h.pinned) { c.lineWidth = 11; c.strokeStyle = CORAL; c.beginPath(); c.arc(h.x, h.y, 25, 0, 7); c.stroke(); c.strokeStyle = SNOW; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(h.x, h.y, 25, i * 1.571 + 0.5, i * 1.571 + 1.07); c.stroke(); } } else { c.fillStyle = h.near ? SUN : SNOW; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; c.beginPath(); c.arc(h.x + Math.cos(a) * 112, h.y + Math.sin(a) * 112, h.near ? 6 : 4.4, 0, 7); c.fill(); } }
  for (const f of [...s.echoes, s.hero]) if (f.rope) { c.strokeStyle = DEEP; c.lineWidth = 5; path(c, [[f.rope.x, f.rope.y + 24], [f.x, f.y]], false); c.stroke(); }
  for (const f of s.shelves) { P([[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w - 16, f.y + 22], [f.x + 16, f.y + 22]], "#7cc4d4"); P([[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w - 7, f.y + 9], [f.x + 7, f.y + 9]], SNOW); }
  s.blues.forEach((f) => ball(c, f, "#a9cbe6", "#7faed4", 0)); s.echoes.forEach((f, i) => ball(c, f, GUESTS[i % 5], ["#c77c20", "#3d8c82", "#c5647a", "#6b62ab", "#8ea13a"][i % 5], i + 1));
  const past = (blue: boolean) => Array.from({ length: 24 }, (_, i) => { const f = v.loop.path[Math.max(0, v.tick - i)]; return blue ? f.twin! : f; });
  scarf(c, past(true), SUN, "#d2982f", v.time); ball(c, s.twin, "#3c79bd", DEEP, 0); band(c, s.twin, SUN); scarf(c, past(false), CORAL, "#b93d30", v.time); ball(c, s.hero, SNOW, SHADE, 0); band(c, s.hero, CORAL);
  c.fillStyle = SNOW; const z = rng(5); for (let i = 0; i < 40; i++) { const x = (z() * W + Math.sin(v.time * 0.8 + i) * 18) % W, y = (z() * H + v.time * z.in(24, 48)) % H; c.beginPath(); c.arc(x, y, z.in(1.8, 4), 0, 7); c.fill(); }
  // Imprint band.
  memo(c, "poster-foot", footing(v), FOOT, (c) => {
    const P = (p: Pt[], col: string) => fill(c, p, col);
  P(rect(0, 1034, W, 46), CORAL); const cw = measure(v.caption, 19, 1.6) + 56; P(rect(W / 2 - cw / 2, 990, cw, 45), CORAL); say(c, v.caption, W / 2, 1021, 19, 3.6, SNOW, 0.5);
  let total = 0; const size = 14, cell = keyList.map(([k, n]) => { const a = measure(k, size, 1.6) + 22, at = total; total += a + measure(n, size, 1.6) + 38; return { a, at }; }), x0 = (W - total + 26) / 2; keyList.forEach(([k, n, id], i) => { const x = x0 + cell[i].at, on = id === "dir" ? !!v.keys.dir : id === "save" ? v.saved : !!(v.keys as any)[id]; P(rect(x, 1043, cell[i].a, 27), on ? SUN : SNOW); say(c, k, x + cell[i].a / 2, 1063.5, size, 3, on ? "#8a2c22" : CORAL, 0.5); say(c, n, x + cell[i].a + 8, 1063.5, size, 2.7, SNOW); });
  });
  memo(c, "poster-tooth", 0, FULL, (c) => c.drawImage(tooth, 0, 0, W, H));
}
export const poster: Style = { id: "ski-poster", name: "Ski poster", load, draw };
