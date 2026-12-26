// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { formatKg } from "../lib/lifts";
import { language, t } from "../i18n";
import { PersonalBests } from "./PersonalBests";

afterEach(cleanup);

const lift = weights.skills.find((s) => s.logWeight)!;

describe("PersonalBests", () => {
  it("renders nothing for a tree with no lifts", () => {
    const { container } = render(<PersonalBests tree={football} log={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("says so when nothing is logged yet", () => {
    render(<PersonalBests tree={weights} log={[]} />);
    expect(screen.getByText(t.lifts.bestsEmpty)).toBeTruthy();
  });

  it("shows the heaviest lift and how far it is up from the first one", () => {
    const log = [
      { skillId: lift.id, date: "2026-12-01", kg: 60 },
      { skillId: lift.id, date: "2026-12-08", kg: 70 },
      { skillId: lift.id, date: "2026-12-15", kg: 65 },
    ];
    render(<PersonalBests tree={weights} log={log} />);
    expect(screen.getByText(lift.name)).toBeTruthy();
    expect(screen.getByText(formatKg(70, language))).toBeTruthy();
    expect(screen.getByText(t.lifts.upFrom(formatKg(60, language), 3))).toBeTruthy();
  });

  it("uses the plain count when the best is also the first lift", () => {
    render(<PersonalBests tree={weights} log={[{ skillId: lift.id, date: "2026-12-01", kg: 60 }]} />);
    expect(screen.getByText(t.lifts.timesLogged(1))).toBeTruthy();
  });
});
