// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { TabBar } from "./TabBar";
import { TABS, type BarTab } from "./tabs";

afterEach(cleanup);

const bar = (active: BarTab) => <TabBar active={active} onChange={() => {}} rank="" summary={[]} />;

describe("new-feature dot", () => {
  it("marks only the fresh tabs", () => {
    const { container } = render(<TabBar active="train" tabs={["train", "progress"]} fresh={["progress"]} onChange={() => {}} rank="" summary={[]} />);
    const items = container.querySelectorAll(".tabbar-item");
    expect(items).toHaveLength(2);
    expect(items[0].querySelector(".tabbar-new")).toBeNull();
    expect(items[1].querySelector(".tabbar-new")).not.toBeNull();
  });
});

const css = readFileSync(resolve(process.cwd(), "src/nav.css"), "utf8");

describe("new-feature dot in the desktop icon rail", () => {
  const rail = css.slice(css.indexOf("(min-width: 701px) and (max-width: 1499px)"));
  it("is positioned over the icon and not clipped with the hidden labels", () => {
    expect(rail).toContain(".tabbar-item span:not(.tabbar-new)");
    expect(rail).toMatch(/\.tabbar-item \.tabbar-new \{ position: absolute;/);
  });
});

describe("phone tab bar highlight", () => {
  it("is a single hidden element that follows the current tab", () => {
    const { container, rerender } = render(bar("train"));
    const glass = () => container.querySelectorAll<HTMLElement>(".tabbar-glass");
    const first = glass()[0];
    expect(glass()).toHaveLength(1);
    expect(first.getAttribute("aria-hidden")).toBe("true");
    expect(first.style.getPropertyValue("--tab-index")).toBe("0");

    rerender(bar("menu"));
    expect(glass()[0]).toBe(first);
    expect(first.style.getPropertyValue("--tab-index")).toBe(String(TABS.indexOf("menu")));
    const current = container.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].className).toBe("tabbar-item");
  });

  it("has one grid column per tab, so a column-wide step lands on the next tab", () => {
    expect(css).toContain("grid-template-columns: repeat(var(--tab-count, 3), minmax(0, 1fr));");
    expect(TABS).toHaveLength(3);
  });

  it("slides with transform only, stays off the sidebar and respects reduced motion", () => {
    expect(css).toMatch(/^\.tabbar-glass \{ display: none; \}/m);
    expect(css).toMatch(/grid-area: 1 \/ 1 \/ 2 \/ 2;/);
    expect(css).toMatch(/transform: translateX\(calc\(var\(--tab-index\) \* 100%\)\);\s*transition: transform var\(--dur-glide\) var\(--ease-glide\);/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[^@]*?\.tabbar-glass \{ transition: none; \}/);
  });
});
