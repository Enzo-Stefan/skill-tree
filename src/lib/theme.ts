export type ThemePreference = "auto" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["auto", "light", "dark"];
export const THEME_KEY = "skill-tree:theme";
export const THEME_COLORS: Record<Theme, string> = { light: "#f1f2f5", dark: "#0b0c0e" };

const LIGHT_QUERY = "(prefers-color-scheme: light)";

export function savedTheme(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : "auto";
  } catch {
    return "auto";
  }
}

let current: ThemePreference = savedTheme();

export function themePreference(): ThemePreference {
  return current;
}

export function resolveTheme(preference: ThemePreference): Theme {
  if (preference !== "auto") return preference;
  return window.matchMedia?.(LIGHT_QUERY).matches ? "light" : "dark";
}

function applyTheme(): void {
  const theme = resolveTheme(current);
  document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute("content", THEME_COLORS[theme]);
}

export function chooseTheme(preference: ThemePreference): boolean {
  current = preference;
  applyTheme();
  try {
    if (preference === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, preference);
    return true;
  } catch {
    return false;
  }
}

export function startTheme(): () => void {
  current = savedTheme();
  applyTheme();
  const system = window.matchMedia?.(LIGHT_QUERY);
  system?.addEventListener?.("change", applyTheme);
  return () => system?.removeEventListener?.("change", applyTheme);
}
