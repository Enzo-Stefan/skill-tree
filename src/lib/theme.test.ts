// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseTheme, savedTheme, startTheme, THEME_COLORS, THEME_KEY } from "./theme";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const html = read("index.html");
const privacy = read("public/privacy.html");
const firstScript = (page: string) => page.match(/<script>([\s\S]*?)<\/script>/)![1];

let systemLight = false;
let listeners: (() => void)[] = [];
function changeSystem(light: boolean) {
  systemLight = light;
  listeners.forEach((listener) => listener());
}

const theme = () => document.documentElement.dataset.theme;
const barColors = () => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content"));
/** Makes reading window.localStorage throw. Spying on Storage.prototype misses the storage vitest.setup.ts installs on newer Node. */
let unblockStorage: (() => void) | undefined;
const blockStorage = () => {
  const original = Object.getOwnPropertyDescriptor(window, "localStorage")!;
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new Error("blocked");
    },
  });
  unblockStorage = () => Object.defineProperty(window, "localStorage", original);
  expect(() => localStorage).toThrow("blocked");
};

beforeEach(() => {
  systemLight = false;
  listeners = [];
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return systemLight;
    },
    addEventListener: (_: string, listener: () => void) => listeners.push(listener),
    removeEventListener: (_: string, listener: () => void) => (listeners = listeners.filter((l) => l !== listener)),
  }));
  document.head.innerHTML = '<meta name="theme-color" content=""><meta name="theme-color" content="">';
});

afterEach(() => {
  unblockStorage?.();
  unblockStorage = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("theme preference", () => {
  it("is Auto when nothing valid is saved or storage throws", () => {
    expect(savedTheme()).toBe("auto");
    localStorage.setItem(THEME_KEY, "purple");
    expect(savedTheme()).toBe("auto");
    localStorage.setItem(THEME_KEY, "light");
    expect(savedTheme()).toBe("light");
    blockStorage();
    expect(savedTheme()).toBe("auto");
  });

  it("follows the system live in Auto, and not after a fixed choice", () => {
    const stop = startTheme();
    expect(theme()).toBe("dark");
    changeSystem(true);
    expect(theme()).toBe("light");
    expect(barColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);

    expect(chooseTheme("dark")).toBe(true);
    changeSystem(true);
    expect(theme()).toBe("dark");
    expect(barColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);

    chooseTheme("auto");
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(theme()).toBe("light");
    stop();
    expect(listeners).toHaveLength(0);
  });

  it("still applies a choice that can't be saved", () => {
    blockStorage();
    expect(chooseTheme("light")).toBe(false);
    changeSystem(false);
    expect(theme()).toBe("light");
  });
});

describe("before first paint", () => {
  const run = () => new Function(firstScript(html))();

  it.each([
    [null, false, "dark"],
    [null, true, "light"],
    ["light", false, "light"],
    ["dark", true, "dark"],
  ] as const)("saved %s with a light system %s gives %s", (saved, light, expected) => {
    if (saved) localStorage.setItem(THEME_KEY, saved);
    systemLight = light;
    run();
    expect(theme()).toBe(expected);
    expect(barColors()).toEqual([THEME_COLORS[expected], THEME_COLORS[expected]]);
  });

  it("falls back to Auto when storage throws", () => {
    localStorage.setItem(THEME_KEY, "dark");
    blockStorage();
    systemLight = true;
    run();
    expect(theme()).toBe("light");
  });

  it("applies the choice on the privacy page too", () => {
    const page = new DOMParser().parseFromString(privacy, "text/html");
    const load = () => {
      document.body.innerHTML = page.getElementById("light")!.outerHTML;
      new Function(firstScript(privacy))();
      return document.getElementById("light")!.getAttribute("media");
    };
    expect(load()).toBe("(prefers-color-scheme: light)");
    localStorage.setItem(THEME_KEY, "dark");
    expect(load()).toBe("not all");
    localStorage.setItem(THEME_KEY, "light");
    expect(load()).toBe("all");
  });

  it("keeps the key and colours in step with the stylesheet and the inline scripts", () => {
    const css = read("src/tokens.css");
    expect(css).not.toContain("prefers-color-scheme");
    expect([...css.matchAll(/--bg: (#\w+);/g)].map((m) => m[1])).toEqual([THEME_COLORS.dark, THEME_COLORS.light]);
    expect(privacy).toContain(THEME_KEY);
    for (const text of [THEME_KEY, THEME_COLORS.light, THEME_COLORS.dark]) expect(html).toContain(text);
  });
});
