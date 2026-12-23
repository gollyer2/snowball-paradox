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
export function restore(store: Pick<Storage, "getItem">, count: number): Data {
  const s = { ...defaults };
  try {
    const raw = JSON.parse(store.getItem(key) ?? "{}");
    for (const k of Object.keys(s) as (keyof Data)[]) {
      if (typeof raw[k] === typeof s[k]) Object.assign(s, { [k]: raw[k] });
    }
    for (const k of ["music", "sound"] as const)
      if (!(s[k] >= 0 && s[k] <= 1)) s[k] = defaults[k];
    for (const k of ["current", "unlocked", "cleared"] as const)
      if (
        !Number.isInteger(s[k]) ||
        s[k] < 0 ||
        s[k] >= (k === "cleared" ? 1 << count : count)
      )
        s[k] = 0;
    s.current = Math.min(s.current, s.unlocked);
  } catch {}
  return s;
}
export function save(s: Data, store: Pick<Storage, "setItem">) {
  try {
    store.setItem(key, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function complete(s: Data, i: number, count: number) {
  s.cleared |= 1 << i;
  s.current = Math.min(count - 1, i + 1);
  s.unlocked = Math.max(s.unlocked, s.current);
  return i + 1 === count;
}
