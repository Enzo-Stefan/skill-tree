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
