// Every menu is laid out here once and drawn by whichever look is on.
import { memo, FULL, W, room, type Box, type Ctx, type Ui } from "../styles/kit.ts";
import { measure } from "../styles/lettering.ts";
import type { Way } from "./guide.ts";
export type Item = { text: string; act: () => void; box: Box; size?: number; lit?: boolean; done?: boolean };
export type Words = { text: string; x: number; y: number; size: number; align?: number };
export type Menu = { id: string; card: Box; words: Words[]; items: Item[]; pick: number; back?: () => void };
export function wrap(text: string, size: number, wide: number) {
  const out = [""];
  for (const w of text.split(" ")) { const next = (out[out.length - 1] + " " + w).trim(); if (measure(next, size) > wide) out.push(w); else out[out.length - 1] = next; }
  return out;
}
/** A column of buttons in a card, as tall as it needs to be. */
export function column(id: string, title: string, list: [string, () => void][], back?: () => void, x = W / 2, y = 0, wide = 560): Menu {
  const h = 60, gap = 12, head = title ? 96 : 34, tall = head + list.length * (h + gap) + 24, top = y || 470 - tall / 2;
  return { id, card: [x - wide / 2, top, wide, tall], back, pick: 0, words: title ? [{ text: title, x, y: top + 64, size: 32, align: 0.5 }] : [],
    items: list.map(([text, act], i) => ({ text, act, box: [x - wide / 2 + 40, top + head + i * (h + gap), wide - 80, h] })) };
}
export function paint(c: Ctx, ui: Ui, m: Menu) {
  const key = m.id + JSON.stringify([m.pick, m.words, m.items.map((i) => [i.text, i.lit, i.done, i.box])]);
  memo(c, "menu", key, FULL, (c) => {
    if (m.card[2]) ui.card(c, m.card);
    for (const w of m.words) ui.text(c, w.text, w.x, w.y, w.size, w.align ?? 0, "card");
    m.items.forEach((it, i) => {
      const [x, y, w, h] = it.box, on = i === m.pick, size = it.size ?? 24, grow = on ? 4 : 0;
      ui.key(c, [x - grow, y - grow, w + grow * 2, h + grow * 2], on || !!it.lit);
      ui.text(c, it.text, x + w / 2, y + h / 2 + size / 2, size, 0.5, on || it.lit ? "lit" : "key");
      if (it.done) { c.fillStyle = "#24603f"; c.strokeStyle = "#fffdf6"; c.lineWidth = 3; c.beginPath(); c.arc(x + w - 5, y + 5, 12, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + w - 10, y + 5); c.lineTo(x + w - 6, y + 9); c.lineTo(x + w + 1, y); c.stroke(); }
    });
  });
}
/** The next button in the direction of an arrow key. */
export function move(m: Menu, dx: number, dy: number) {
  const mid = (b: Box) => [b[0] + b[2] / 2, b[1] + b[3] / 2], [x, y] = mid(m.items[m.pick].box);
  let best = -1, cost = Infinity;
  m.items.forEach((it, i) => { const [a, b] = mid(it.box), along = (a - x) * dx + (b - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (i !== m.pick && along > 4 && (dx ? off < 30 : true) && along + off * 2 < cost) { cost = along + off * 2; best = i; } });
  if (best >= 0) m.pick = best; return best >= 0;
}
const drops = new Map<string, HTMLCanvasElement>();
function drop(color: string, k: number) {
  const id = color + k; let el = drops.get(id); if (el) return el;
  el = document.createElement("canvas"); el.width = el.height = Math.ceil(13 * k); const c = el.getContext("2d")!; c.scale(k, k);
  for (const [r, col] of [[5.6, "rgba(20,18,30,.75)"], [3.8, color]] as const) { c.fillStyle = col; c.beginPath(); c.arc(6.5, 6.5, r, 0, 7); c.fill(); }
  drops.set(id, el); return el;
}
/** The way through a step: a few dots ahead of the ball. They are painted under it. */
export function dots(c: Ctx, ui: Ui, p: Way, from: number) {
  const f = 1.5 / room.z; // The big last room is drawn smaller, so its signs are made bigger.
  for (const [line, color] of [[p.blue, "#8fcdf0"], [p.line, ui.dot]] as const) {
    const el = drop(color, c.getTransform().a * f), z = 11 * f;
    let left = 12; for (let i = Math.max(1, from); i < line.length; i++) { const a = line[i - 1], b = line[i]; left += Math.hypot(b.x - a.x, b.y - a.y); if (left < 42 * f) continue; left = 0; c.drawImage(el, b.x - z / 2, b.y - z / 2, z, z); }
  }
}
/** Where the ball would fly if the rope were let go of now. */
export function arc(c: Ctx, ui: Ui, line: { x: number; y: number }[], lands: boolean) {
  const el = drop(lands ? ui.dot : "#ffffff", c.getTransform().a); c.save(); line.forEach((p, i) => { const z = 12 - i * 0.35; c.globalAlpha = lands ? 1 : 0.75; if (z > 3) c.drawImage(el, p.x - z / 2, p.y - z / 2, z, z); }); c.restore();
}
/** A key to press right here, right now. */
export function bubble(c: Ctx, ui: Ui, name: string, text: string, x: number, y: number) { const w = measure(text, 15) + 24; memo(c, "bubble", name + text + Math.round(x) + "," + Math.round(y), [x - w / 2 - 4, y - 20, w + 8, 40], (c) => { ui.key(c, [x - w / 2, y - 15, w, 30], true); ui.text(c, text, x, y + 7.5, 15, 0.5, "lit"); }); }
/** The signs: one wherever a key goes down. */
export function signs(c: Ctx, ui: Ui, name: string, p: Way) {
  const f = 1.5 / room.z;
  p.signs.forEach((s, i) => {
    const w = measure(s.text, 15 * f) + 24 * f, x = s.cx, go = Math.sign(s.at - s.y), x0 = Math.min(s.x, x - w / 2) - 10, x1 = Math.max(s.x, x + w / 2) + 10, y0 = Math.min(s.y, s.at) - 24 * f;
    memo(c, "sign" + i, name, [x0, y0, x1 - x0, Math.abs(s.at - s.y) + 48 * f], (c) => {
      c.strokeStyle = "rgba(20,18,30,.75)"; c.lineWidth = 6; c.beginPath(); c.moveTo(s.x, s.y + go * 27); c.lineTo(x, s.at); c.stroke(); c.strokeStyle = ui.dot; c.lineWidth = 3; c.stroke();
      ui.key(c, [x - w / 2, s.at - 15 * f, w, 30 * f], true); ui.text(c, s.text, x, s.at + 7.5 * f, 15 * f, 0.5, "lit");
    });
  });
}
