const SEEN_KEY = "skill-tree:tutorial-seen";

export function loadTutorialSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveTutorialSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage can be blocked. Then the tutorial is offered again next visit.
  }
}
