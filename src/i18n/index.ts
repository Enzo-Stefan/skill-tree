import { en, type Strings } from "./en";
import { es } from "./es";

export type Language = "en" | "es";

export const LANGUAGES: { code: Language; name: string }[] = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
];

const STRINGS: Record<Language, Strings> = { en, es };
const LANGUAGE_KEY = "skill-tree:language";

function isLanguage(code: string): code is Language {
  return code in STRINGS;
}

/**
 * Languages the app picks on its own from the phone's setting. A language goes here once a fluent
 * speaker has checked it. Until then it only shows when picked in Settings, so nobody gets an
 * unchecked draft without asking for it. Spanish is waiting for that check (#19).
 */
export const PHONE_LANGUAGES: readonly Language[] = ["en"];

export function phoneLanguage(preferred: readonly string[], allowed: readonly Language[] = PHONE_LANGUAGES): Language {
  for (const tag of preferred) {
    const code = tag.toLowerCase().split("-")[0];
    if (isLanguage(code) && allowed.includes(code)) return code;
  }
  return "en";
}

export function savedLanguage(): Language | null {
  try {
    const code = localStorage.getItem(LANGUAGE_KEY);
    return code && isLanguage(code) ? code : null;
  } catch {
    return null;
  }
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language ?? ""];
}

export const language: Language = savedLanguage() ?? phoneLanguage(browserLanguages());

export const deviceLanguage: Language = phoneLanguage(browserLanguages());

export const t: Strings = STRINGS[language];

if (typeof document !== "undefined") document.documentElement.lang = language;

/**
 * Save the choice (null follows the phone) and reload, because text is read once when the app starts.
 * "unchanged" if it is already the choice; "notSaved" if the browser blocked saving (some private
 * windows do), in which case nothing reloads, since the reloaded app would forget the choice.
 */
export function chooseLanguage(
  code: Language | null,
  reload: () => void = () => window.location.reload(),
): "reloading" | "unchanged" | "notSaved" {
  if (code === savedLanguage()) return "unchanged";
  try {
    if (code) localStorage.setItem(LANGUAGE_KEY, code);
    else localStorage.removeItem(LANGUAGE_KEY);
  } catch {
    return "notSaved";
  }
  reload();
  return "reloading";
}

export type { Strings };
