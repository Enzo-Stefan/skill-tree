
const SKIPPED_KEY = "skill-tree:welcome-skipped";

export function loadWelcomeSkipped(): boolean {
  try {
    return localStorage.getItem(SKIPPED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveWelcomeSkipped(): void {
  try {
    localStorage.setItem(SKIPPED_KEY, "1");
  } catch {
    // Storage can be blocked. Then the sign-in screen is shown again next visit.
  }
}
