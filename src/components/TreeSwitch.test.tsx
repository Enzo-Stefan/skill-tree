// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import type { TreeSummary } from "../lib/activeTree";
import { TreeSwitch } from "./TreeSwitch";

afterEach(cleanup);

const summary = (id: string, extra: Partial<TreeSummary> = {}): TreeSummary => ({
  id,
  title: id,
  shortName: id.toUpperCase(),
  tagline: "",
  done: 2,
  total: 10,
  rank: "",
  active: false,
  ...extra,
});

describe("TreeSwitch", () => {
  it("renders nothing for a single tree", () => {
    const { container } = render(<TreeSwitch trees={[summary("a", { active: true })]} onSwitch={async () => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it("selects the active tree, shows counts and keeps only that tab in the tab order", () => {
    render(<TreeSwitch trees={[summary("a"), summary("b", { active: true })]} onSwitch={async () => {}} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((x) => x.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(tabs.map((x) => x.tabIndex)).toEqual([-1, 0]);
    expect(tabs[0].textContent).toContain("2/10");
  });

  it("switches to another tree and ignores a tap on the active or coming-soon tree", async () => {
    const onSwitch = vi.fn(async () => {});
    render(<TreeSwitch trees={[summary("a", { active: true }), summary("b"), summary("c", { soon: true })]} onSwitch={onSwitch} />);
    fireEvent.click(screen.getByRole("tab", { name: /^A/ }));
    fireEvent.click(screen.getByRole("tab", { name: t.treeSwitch.soonLabel("C") }));
    expect(onSwitch).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole("tab", { name: /^B/ })));
    expect(onSwitch).toHaveBeenCalledWith("b");
  });

  it("marks the tab busy and blocks a second switch while one is in flight", async () => {
    let release = () => {};
    const onSwitch = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    render(<TreeSwitch trees={[summary("a", { active: true }), summary("b"), summary("c")]} onSwitch={onSwitch} />);
    fireEvent.click(screen.getByRole("tab", { name: /^B/ }));
    expect(screen.getByRole("tab", { name: /^B/ }).getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("tab", { name: /^C/ }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: /^C/ }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
    await act(async () => release());
    expect(screen.getByRole("tab", { name: /^B/ }).getAttribute("aria-busy")).toBe("false");
  });
});
