
type Counts<T> = Map<string, { entry: T; count: number }>;

function count<T>(list: T[], key: (e: T) => string): Counts<T> {
  const counts: Counts<T> = new Map();
  for (const e of list) {
    const k = key(e);
    const seen = counts.get(k);
    if (seen) seen.count++;
    else counts.set(k, { entry: e, count: 1 });
  }
  return counts;
}

function expand<T>(counts: Counts<T>): T[] {
  const out: T[] = [];
  for (const { entry, count: n } of counts.values()) for (let i = 0; i < n; i++) out.push(entry);
  return out;
}

export function mergeCounted<T>(a: T[], b: T[], key: (e: T) => string): T[] {
  const counts = count(a, key);
  for (const [k, theirs] of count(b, key)) {
    const ours = counts.get(k);
    if (!ours || theirs.count > ours.count) counts.set(k, theirs);
  }
  return expand(counts);
}

export function replayCounted<T>(onto: T[], from: T[], to: T[], key: (e: T) => string): T[] {
  const out = count(onto, key);
  const before = count(from, key);
  const after = count(to, key);
  for (const k of new Set([...before.keys(), ...after.keys()])) {
    const here = after.get(k)?.count ?? 0;
    const change = here - (before.get(k)?.count ?? 0);
    if (change === 0) continue;
    const entry = (after.get(k) ?? before.get(k))!.entry;
    const there = out.get(k)?.count ?? 0;
    const n =
      change > 0
        ? Math.min(there + change, Math.max(there, here))
        : Math.max(there + change, Math.min(there, here), 0);
    if (n === 0) out.delete(k);
    else out.set(k, { entry, count: n });
  }
  return expand(out);
}
