
const key = (treeId: string, kind: string) => `skill-tree:${treeId}:${kind}-owner`;

export function getOwner(treeId: string, kind: string): string | null {
  try {
    return localStorage.getItem(key(treeId, kind));
  } catch {
    return null;
  }
}

export function setOwner(treeId: string, kind: string, userId: string): void {
  try {
    localStorage.setItem(key(treeId, kind), userId);
  } catch {
    // Storage can be blocked. Then the next sign-in cannot tell, and merges as for a guest.
  }
}

export function belongsToAnother(treeId: string, kind: string, userId: string): boolean {
  const owner = getOwner(treeId, kind);
  return owner !== null && owner !== userId;
}
