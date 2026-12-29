// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { chooseAppIcon, savedAppIcon, startAppIcon } from "./appIcon";

const href = (rel: string) => document.querySelector(`link[rel="${rel}"]`)!.getAttribute("href");

describe("app icon", () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<link rel="icon" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">';
  });

  it("is dark until the player picks another", () => {
    expect(savedAppIcon()).toBe("dark");
  });

  it("swaps the tab icon, home screen icon and manifest, and remembers it", () => {
    expect(chooseAppIcon("light")).toBe(true);
    expect([href("icon"), href("apple-touch-icon"), href("manifest")]).toEqual(["/favicon-light.svg", "/apple-touch-icon-light.png", "/manifest-light.webmanifest"]);
    expect(savedAppIcon()).toBe("light");
    chooseAppIcon("dark");
    expect(href("apple-touch-icon")).toBe("/apple-touch-icon.png");
  });

  it("applies the saved choice at startup", () => {
    localStorage.setItem("skill-tree:icon", "light");
    startAppIcon();
    expect(href("apple-touch-icon")).toBe("/apple-touch-icon-light.png");
  });
});
