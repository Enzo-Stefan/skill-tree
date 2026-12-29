/** The icon used when the app is added to the home screen, and in the browser tab. */
export type AppIcon = "dark" | "light";

export const APP_ICONS: readonly AppIcon[] = ["dark", "light"];
export const APP_ICON_KEY = "skill-tree:icon";

export function savedAppIcon(): AppIcon {
  try {
    return localStorage.getItem(APP_ICON_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function applyAppIcon(icon: AppIcon): void {
  const suffix = icon === "light" ? "-light" : "";
  const links: [string, string][] = [
    ['link[rel="icon"]', `/favicon${suffix}.svg`],
    ['link[rel="apple-touch-icon"]', `/apple-touch-icon${suffix}.png`],
    ['link[rel="manifest"]', `/manifest${suffix}.webmanifest`],
  ];
  for (const [selector, href] of links) document.querySelector(selector)?.setAttribute("href", href);
}

/** Returns false when the choice could not be saved. */
export function chooseAppIcon(icon: AppIcon): boolean {
  applyAppIcon(icon);
  try {
    localStorage.setItem(APP_ICON_KEY, icon);
    return true;
  } catch {
    return false;
  }
}

export function startAppIcon(): void {
  applyAppIcon(savedAppIcon());
}
