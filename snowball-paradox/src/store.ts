// Progress and settings, kept by name so that rooms can move without losing a save.
const KEY = "snowball-paradox-2";
export type Save = { done: Record<string, number>; at: number; look: string; sound: boolean; music: boolean; /** Things that were already explained. */ met: string[] };
export const fresh = (): Save => ({ done: {}, at: 0, look: "knitwear", sound: true, music: true, met: [] });
export function restore(count: number, store?: Pick<Storage, "getItem">): Save {
  const s = fresh();
  try {
    const raw = JSON.parse((store ?? localStorage).getItem(KEY) ?? "{}");
    if (raw.done && typeof raw.done === "object") for (const [k, v] of Object.entries(raw.done)) if (Number.isInteger(v) && (v as number) >= 0) s.done[k] = v as number;
    if (Number.isInteger(raw.at) && raw.at >= 0 && raw.at < count) s.at = raw.at;
    if (typeof raw.look === "string") s.look = raw.look;
    if (Array.isArray(raw.met)) s.met = raw.met.filter((k: unknown) => typeof k === "string");
    for (const k of ["sound", "music"] as const) if (typeof raw[k] === "boolean") s[k] = raw[k];
  } catch {}
  return s;
}
export function keep(s: Save, store?: Pick<Storage, "setItem">) { try { (store ?? localStorage).setItem(KEY, JSON.stringify(s)); } catch {} }
