// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { football } from "../data/football";
import { t } from "../i18n";
import { Header } from "./Header";

afterEach(cleanup);

describe("Train header", () => {
  it("keeps the privacy link on the home screen and level picking one tap away", () => {
    const onChangeLevel = vi.fn();
    const { container, getByRole } = render(<Header tree={football} doneCount={0} playerLevelName={null} onChangeLevel={onChangeLevel} />);
    expect(getByRole("link", { name: t.header.privacy }).getAttribute("href")).toBe("/privacy.html");
    expect(getByRole("link", { name: t.header.privacy }).closest(".brand-tagline")).toBeNull();
    expect(container.querySelector(".brand-tagline")!.textContent).toBe(football.tagline);
    expect(container.querySelector(".brand-rank")!.textContent).toContain(t.header.skillsCount(0, football.skills.length));
    fireEvent.click(getByRole("button", { name: t.header.level(null) }));
    expect(onChangeLevel).toHaveBeenCalledTimes(1);
  });
});
