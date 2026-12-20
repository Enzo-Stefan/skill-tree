// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PRACTICE_DAYS_PER_WEEK, STREAK_WEEKS } from "../lib/streak";
import { t } from "../i18n";
import { LevelUpBanner } from "./LevelUpBanner";

afterEach(cleanup);

describe("LevelUpBanner", () => {
  it("states the streak that earned the question and asks whether the player improved", () => {
    render(<LevelUpBanner onYes={() => {}} onLater={() => {}} />);
    const region = screen.getByRole("region", { name: t.levelUp.label });
    expect(region.textContent).toContain(t.levelUp.trainedFor(PRACTICE_DAYS_PER_WEEK, STREAK_WEEKS));
    expect(region.textContent).toContain(t.levelUp.improved);
  });

  it("reports Yes and Not yet separately", () => {
    const onYes = vi.fn();
    const onLater = vi.fn();
    render(<LevelUpBanner onYes={onYes} onLater={onLater} />);
    fireEvent.click(screen.getByRole("button", { name: t.levelUp.yes }));
    expect(onYes).toHaveBeenCalledTimes(1);
    expect(onLater).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: t.levelUp.notYet }));
    expect(onLater).toHaveBeenCalledTimes(1);
  });
});
