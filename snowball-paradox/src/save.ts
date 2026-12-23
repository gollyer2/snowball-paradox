export const defaults = {
  music: 0.55,
  sound: 0.65,
  still: false,
  low: false,
  slow: false,
  hints: true,
  unlocked: 0,
  current: 0,
  cleared: 0,
  started: false,
};
export type Data = typeof defaults;
const key = "snowball-paradox-1";
// The last two bits are the two unnumbered archive puzzles. Keep masks unsigned.
export const MAIN = 30;
const earlier = [0, 1, 2, 3, 4, 30, 25, 26, 27, 31, 28, 29];
const original = [0, 1, 2, 4, 6, 7, 9, 11].map((i) => earlier[i]);
export const marked = (s: Data, i: number) => !!(s.cleared & (1 << i));
export const available = (s: Data, i: number) =>
  i >= MAIN ||
  i % 5 === 0 ||
  i <= s.unlocked ||
  marked(s, i) ||
  marked(s, i - 1) ||
  s.current === i;
export function restore(store: Pick<Storage, "getItem">, count: number): Data {
  const s = { ...defaults };
  try {
    const raw = JSON.parse(store.getItem(key) ?? "{}");
    if (raw.edition !== 3 && count === 32) {
      const map = raw.edition === 2 ? earlier : original;
      const old = (n: number) =>
        Number.isInteger(n) && n >= 0 && n < map.length ? n : 0;
      raw.current = map[Math.min(old(raw.current), old(raw.unlocked))];
      raw.unlocked = Math.min(4, old(raw.unlocked));
      raw.cleared =
        Number.isInteger(raw.cleared) &&
        raw.cleared >= 0 &&
        raw.cleared < 2 ** map.length
          ? map.reduce(
              (bits, index, old) =>
                bits + ((raw.cleared >> old) & 1) * 2 ** index,
              0,
            )
          : 0;
    }
    for (const k of Object.keys(s) as (keyof Data)[]) {
      if (typeof raw[k] === typeof s[k]) Object.assign(s, { [k]: raw[k] });
    }
    for (const k of ["music", "sound"] as const)
      if (!(s[k] >= 0 && s[k] <= 1)) s[k] = defaults[k];
    for (const k of ["current", "unlocked", "cleared"] as const)
      if (
        !Number.isInteger(s[k]) ||
        s[k] < 0 ||
        s[k] >= (k === "cleared" ? 2 ** count : count)
      )
        s[k] = 0;
    if (count < 32) s.current = Math.min(s.current, s.unlocked);
  } catch {}
  return s;
}
export function save(s: Data, store: Pick<Storage, "setItem">) {
  try {
    store.setItem(key, JSON.stringify({ ...s, edition: 3 }));
    return true;
  } catch {
    return false;
  }
}
export function complete(s: Data, i: number, count: number) {
  s.cleared = (s.cleared | (1 << i)) >>> 0;
  const end = Math.min(count, MAIN) - 1;
  if (i <= end) {
    s.current = Math.min(end, i + 1);
    while (s.unlocked < end && marked(s, s.unlocked)) s.unlocked++;
  }
  return i === end;
}
