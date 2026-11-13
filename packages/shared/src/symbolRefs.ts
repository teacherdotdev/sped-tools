// Checking symbols read from anywhere untrusted (localStorage, a backup, a favorites
// file from another app) and repairing what can be repaired.
import { pictogramLook } from "./arasaac/appearance.ts";
import { MAX_LABEL_LENGTH, symbolKey, type SymbolRef } from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A valid symbol, or `null`. Words are cut to `MAX_LABEL_LENGTH`. */
export function toSymbolRef(value: unknown): SymbolRef | null {
  if (!isRecord(value)) return null;
  const label =
    typeof value.label === "string"
      ? value.label.slice(0, MAX_LABEL_LENGTH)
      : "";
  if (
    value.kind === "arasaac" &&
    typeof value.id === "number" &&
    Number.isFinite(value.id)
  ) {
    return {
      kind: "arasaac",
      id: value.id,
      label,
      ...pictogramLook(value.skin, value.hair),
    };
  }
  if (value.kind === "upload" && typeof value.id === "string" && value.id) {
    return { kind: "upload", id: value.id, label };
  }
  return null;
}

/** The valid symbols in a list, without repeats (by `symbolKey`), at most `max`. */
export function toSymbolList(value: unknown, max = Infinity): SymbolRef[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const list: SymbolRef[] = [];
  for (const item of value) {
    const ref = toSymbolRef(item);
    if (!ref) continue;
    const key = symbolKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(ref);
    if (list.length >= max) break;
  }
  return list;
}

/**
 * `favorites` with each of `added` that isn't already there put after them, and how
 * many were new. Used when favorites come in from another app's file.
 */
export function mergeFavorites(
  favorites: readonly SymbolRef[],
  added: readonly SymbolRef[],
): { favorites: SymbolRef[]; added: number } {
  const keys = new Set(favorites.map(symbolKey));
  const merged = [...favorites];
  for (const ref of added) {
    const key = symbolKey(ref);
    if (keys.has(key)) continue;
    keys.add(key);
    merged.push({ ...ref });
  }
  return { favorites: merged, added: merged.length - favorites.length };
}
