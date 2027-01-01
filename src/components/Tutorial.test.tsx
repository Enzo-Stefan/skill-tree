// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import { TOUR_STEPS } from "./tour";
import { Tutorial } from "./Tutorial";

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("Tutorial tabs step", () => {
  it.each([
    [["progress", "settings"], t.tour.steps.tabs],
    [["settings"], t.tour.steps.settings],
  ])("only describes the tabs on screen: %j", (tabs, text) => {
    document.body.innerHTML = `<nav class="tabbar">${tabs.map((tab) => `<button data-tab="${tab}"></button>`).join("")}</nav>`;
    render(<Tutorial step={TOUR_STEPS.length - 1} onStep={() => {}} onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: text.title }).textContent).toContain(text.body);
  });
});

describe("Tutorial highlight", () => {
  it.each([
    ["leaves space around the target", new DOMRect(20, 100, 200, 30), { top: "94px", left: "14px", width: "212px", height: "42px" }],
    ["stays on the screen", new DOMRect(2, 3, 200, 30), { top: "0px", left: "0px", width: "208px", height: "39px" }],
  ])("%s", (_, rect, style) => {
    document.body.innerHTML = '<div class="chooser-list"></div>';
    document.querySelector(".chooser-list")!.getBoundingClientRect = () => rect;
    const { container } = render(<Tutorial step={0} onStep={() => {}} onClose={() => {}} />);
    expect(container.querySelector<HTMLElement>(".tour-highlight")!.style).toMatchObject(style);
  });
});
