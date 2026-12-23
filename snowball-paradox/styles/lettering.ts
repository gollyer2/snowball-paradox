// A single stroke alphabet, drawn for this game. Each style inks the same
// skeletons with its own tool, so no two styles share a letterform.
// M/L move and draw. O starts an arc, A continues into one (cx cy rx ry from to).
const G: Record<string, [number, string]> = {
  A: [5, "M0 0L2.5 7L5 0M.9 2.3L4.1 2.3"], B: [4.4, "M0 0L0 7L2.2 7A2.2 5.35 1.7 1.65 90 -90L0 3.7M2.2 3.7A2.4 1.85 2 1.85 90 -90L0 0"],
  C: [5, "O3 3.5 3 3.5 48 312"], D: [4.9, "M0 0L0 7L1.5 7A1.5 3.5 3.4 3.5 90 -90L0 0"], E: [3.8, "M3.8 7L0 7L0 0L3.8 0M0 3.6L3.1 3.6"],
  F: [3.7, "M3.7 7L0 7L0 0M0 3.6L3 3.6"], G: [5.4, "O3 3.5 3 3.5 48 270L5.4 .6L5.4 3L3.4 3"], H: [4.7, "M0 0L0 7M4.7 0L4.7 7M0 3.6L4.7 3.6"],
  I: [0.4, "M.2 0L.2 7"], J: [3.2, "M3.2 7L3.2 1.7A1.6 1.7 1.6 1.7 0 -170"], K: [4.4, "M0 0L0 7M4.2 7L0 2.7M1.4 4.1L4.4 0"], L: [3.6, "M0 7L0 0L3.6 0"],
  M: [6, "M0 0L.5 7L3 1.6L5.5 7L6 0"], N: [4.8, "M0 0L0 7L4.8 0L4.8 7"], O: [6, "O3 3.5 3 3.5 90 450"], P: [4.2, "M0 0L0 7L2.2 7A2.2 5.1 2 1.9 90 -90L0 3.2"],
  Q: [6.1, "O3 3.5 3 3.5 90 450M3.7 1.9L6 -.4"], R: [4.4, "M0 0L0 7L2.2 7A2.2 5.2 1.9 1.8 90 -90L0 3.4M2.2 3.4L4.4 0"],
  S: [4.2, "O2.1 5.2 1.9 1.8 25 270A2.1 1.7 2.1 1.7 90 -160"], T: [4.8, "M0 7L4.8 7M2.4 7L2.4 0"], U: [4.7, "M0 7L0 2.35A2.35 2.35 2.35 2.35 180 360L4.7 7"],
  V: [4.8, "M0 7L2.4 0L4.8 7"], W: [7, "M0 7L1.7 0L3.5 5.4L5.3 0L7 7"], X: [4.6, "M0 7L4.6 0M4.6 7L0 0"], Y: [4.6, "M0 7L2.3 3.4L4.6 7M2.3 3.4L2.3 0"], Z: [4.4, "M0 7L4.4 7L0 0L4.4 0"],
  a: [3.8, "O1.9 2.2 1.9 2.2 0 360M3.8 4.4L3.8 0"], b: [3.8, "M0 7L0 0M0 2.2O1.9 2.2 1.9 2.2 0 360"], c: [3.4, "O1.9 2.2 1.9 2.2 45 315"],
  d: [3.8, "O1.9 2.2 1.9 2.2 0 360M3.8 7L3.8 0"], e: [3.8, "M0 2.3L3.8 2.3A1.9 2.2 1.9 2.2 0 318"], f: [2.4, "M2.4 6.8A1.9 5.6 1.1 1.3 80 180L.8 0M0 4.3L2.2 4.3"],
  g: [3.8, "O1.9 2.2 1.9 2.2 0 360M3.8 4.4L3.8 -.6A1.9 -.6 1.9 1.6 0 -160"], h: [3.5, "M0 7L0 0M0 2.6A1.75 2.7 1.75 1.7 180 0L3.5 0"], i: [0.4, "M.2 4.4L.2 0M.2 6.1L.2 6.3"],
  j: [1.2, "M1 4.4L1 -.9A.1 -.9 .9 1.2 0 -90M1 6.1L1 6.3"], k: [3.4, "M0 7L0 0M3.2 4.4L0 1.6M1.2 2.7L3.4 0"], l: [0.4, "M.2 7L.2 0"],
  m: [5.8, "M0 4.4L0 0M0 2.8A1.45 2.9 1.45 1.5 180 0L2.9 0M2.9 2.8A4.35 2.9 1.45 1.5 180 0L5.8 0"], n: [3.5, "M0 4.4L0 0M0 2.6A1.75 2.7 1.75 1.7 180 0L3.5 0"],
  o: [3.8, "O1.9 2.2 1.9 2.2 90 450"], p: [3.8, "M0 4.4L0 -2.2M0 2.2O1.9 2.2 1.9 2.2 0 360"], q: [3.8, "O1.9 2.2 1.9 2.2 0 360M3.8 4.4L3.8 -2.2"], r: [2.2, "M0 4.4L0 0M0 2.5A1.7 2.6 1.7 1.8 180 72"],
  s: [2.8, "O1.4 3.3 1.3 1.1 25 270A1.4 1.1 1.4 1.1 90 -160"], t: [2.4, "M.8 6.2L.8 1.2A1.9 1.2 1.1 1.2 180 290M0 4.4L2.3 4.4"], u: [3.5, "M0 4.4L0 1.7A1.75 1.7 1.75 1.7 180 360M3.5 4.4L3.5 0"],
  v: [3.4, "M0 4.4L1.7 0L3.4 4.4"], w: [5, "M0 4.4L1.25 0L2.5 3.5L3.75 0L5 4.4"], x: [3.2, "M0 4.4L3.2 0M3.2 4.4L0 0"], y: [3.4, "M0 4.4L1.75 .1M3.4 4.4L1 -2.2"], z: [3, "M0 4.4L3 4.4L0 0L3 0"],
  "0": [4.6, "O2.3 3.5 2.3 3.5 90 450"], "1": [2, "M0 5.6L1.6 7L1.6 0"], "2": [4.2, "O2.1 5 2 2 165 -30L0 0L4.2 0"], "3": [4.1, "O2 5.3 1.8 1.7 150 -90A2 1.8 2.1 1.8 90 -150"],
  "4": [4.5, "M3.3 0L3.3 7L0 2L4.5 2"], "5": [4.1, "M3.7 7L.5 7L.2 3.8A2 2.2 2.1 2.2 125 -150"], "6": [4.2, "M3.2 7L.4 3.2M.0 2.1O2.1 2.1 2.1 2.1 90 450"], "7": [4.1, "M0 7L4.1 7L1.3 0"],
  "8": [4.2, "O2.1 5.3 1.7 1.7 -90 270O2.1 1.8 2.1 1.8 90 450"], "9": [4.2, "O2.1 4.9 2.1 2.1 -90 270M3.9 4L1 0"],
  ".": [0.4, "M.2 0L.2 .2"], ",": [0.7, "M.5 .3L0 -1.2"], "'": [0.3, "M.2 7L.1 5.6"], "-": [2.4, "M0 2.6L2.4 2.6"], "/": [2.8, "M0 -.6L2.8 7.4"], "?": [3.6, "O1.8 5.3 1.8 1.7 170 -60L1.8 2.3M1.8 0L1.8 .2"], "!": [0.4, "M.2 7L.2 2.2M.2 0L.2 .2"], ":": [0.4, "M.2 0L.2 .2M.2 3.6L.2 3.8"],
};
export type Stroke = [number, number][];
const cache = new Map<string, Stroke[]>();
function strokes(ch: string) {
  if (cache.has(ch)) return cache.get(ch)!;
  const out: Stroke[] = [];
  let cur: Stroke = [];
  for (const m of (G[ch]?.[1] ?? "").matchAll(/([MLOA])([^MLOA]*)/g)) {
    const n = (m[2].match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (m[1] === "M" || m[1] === "O") out.push((cur = []));
    if (m[1] === "M" || m[1] === "L") cur.push([n[0], n[1]]);
    else {
      const [cx, cy, rx, ry, a, b] = n, k = Math.max(4, Math.ceil(Math.abs(b - a) / 15));
      for (let i = 0; i <= k; i++) {
        const r = ((a + ((b - a) * i) / k) * Math.PI) / 180;
        cur.push([cx + rx * Math.cos(r), cy + ry * Math.sin(r)]);
      }
    }
  }
  const done = out.filter((s) => s.length > 1);
  cache.set(ch, done);
  return done;
}
export function measure(s: string, size: number, track = 1.5) {
  let w = 0;
  for (const c of s) w += (c === " " ? 2.6 : (G[c]?.[0] ?? 2)) + track;
  return ((w - track) * size) / 7;
}
/** Polylines in pixels. (x, y) is the baseline, size is the cap height. */
export function letters(s: string, x: number, y: number, size: number, align = 0, track = 1.5) {
  const k = size / 7, out: Stroke[] = [];
  let at = x - measure(s, size, track) * align;
  for (const c of s) {
    if (c !== " ") for (const st of strokes(c)) out.push(st.map(([a, b]) => [at + a * k, y - b * k]));
    at += ((c === " " ? 2.6 : (G[c]?.[0] ?? 2)) + track) * k;
  }
  return out;
}
