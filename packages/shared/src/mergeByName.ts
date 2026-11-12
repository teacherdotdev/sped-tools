// Adding saved boards (e.g. timetables) from a backup file to the ones already here.
// A board with the same name as one here replaces it, keeping the id here (so the board
// on screen stays on screen); any other is added at the end. Pure, so it is tested
// on its own.

export interface Named {
  id: string;
  name: string;
}

export interface MergeByNameResult<T> {
  list: T[];
  /** Boards that were new here. */
  added: number;
  /** Boards that replaced one with the same name. */
  replaced: number;
  /** New boards left out because the list was full. */
  skipped: number;
}

/** Names match whatever their case or surrounding spaces. */
function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase();
}

export function mergeByName<T extends Named>(
  existing: readonly T[],
  incoming: readonly T[],
  max: number,
  newId: () => string,
): MergeByNameResult<T> {
  const list = [...existing];
  const ids = new Set(existing.map((item) => item.id));
  // Each board here can be replaced once; a second one in the file with the same
  // name is added rather than overwriting the first.
  const byName = new Map<string, number>();
  existing.forEach((item, i) => {
    const key = nameKey(item.name);
    if (!byName.has(key)) byName.set(key, i);
  });

  let added = 0;
  let replaced = 0;
  let skipped = 0;
  for (const item of incoming) {
    const key = nameKey(item.name);
    const at = byName.get(key);
    if (at !== undefined) {
      byName.delete(key);
      list[at] = { ...item, id: existing[at].id };
      replaced++;
      continue;
    }
    if (list.length >= max) {
      skipped++;
      continue;
    }
    const id = ids.has(item.id) ? newId() : item.id;
    ids.add(id);
    list.push({ ...item, id });
    added++;
  }
  return { list, added, replaced, skipped };
}
