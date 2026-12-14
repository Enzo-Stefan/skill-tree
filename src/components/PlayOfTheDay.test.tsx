// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { TheoryTier } from "../data/theory";
import { t } from "../i18n";
import { applyPlay, pickPlay, saveAnswer } from "../lib/theory";
import type { XpEvent } from "../lib/xp";
import { PlayOfTheDay } from "./PlayOfTheDay";

const DAY = "2026-12-06";
const NOW = "2026-12-06T10:00:00.000Z";

function Harness({ position = null, start = [], day = DAY, level = "beginner" }: { position?: string | null; start?: XpEvent[]; day?: string; level?: string | null }) {
  const [events, setEvents] = useState(start);
  return (
    <PlayOfTheDay
      treeId="football"
      day={day}
      level={level}
      position={position}
      events={events}
      onAnswer={(day: string, tier: TheoryTier) => setEvents((e) => applyPlay(e, day, tier, NOW))}
    />
  );
}

const question = pickPlay(DAY, "beginner", null)!;
const best = question.options.find((o) => o.tier === "best")!;
const open = (container: HTMLElement) => {
  const details = container.querySelector("details")!;
  fireEvent.click(details.querySelector("summary")!);
  return details;
};

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("PlayOfTheDay", () => {
  it("is closed by default and shows what it can pay", () => {
    const { container } = render(<Harness />);
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    expect(within(details.querySelector("summary")!).getByText(t.theory.title)).toBeTruthy();
    expect(within(details.querySelector("summary")!).getByText(t.theory.figureOpen(30))).toBeTruthy();
  });

  it("offers the options as a labelled group of radios, with the answer locked until one is chosen", () => {
    const { container } = render(<Harness />);
    open(container);
    const group = screen.getByRole("group", { name: (n) => n.startsWith(question.scenario) && n.includes(t.theory.choose) });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(question.options.length);
    expect(new Set(radios.map((r) => r.getAttribute("name"))).size).toBe(1);
    const lock = screen.getByRole("button", { name: t.theory.lockIn }) as HTMLButtonElement;
    expect(lock.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(best.text));
    expect(lock.disabled).toBe(false);
  });

  it("answers from the keyboard form: choose, then submit, and shows every explanation and the XP", () => {
    const { container } = render(<Harness />);
    const details = open(container);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(details.querySelector("form")!);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toContain(t.theory.tiers.best);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toContain(t.theory.earned(20));
    for (const o of question.options) {
      expect(screen.getByText(o.text)).toBeTruthy();
      expect(screen.getByText(o.why)).toBeTruthy();
    }
    expect(screen.getByText(new RegExp(t.theory.yourAnswer))).toBeTruthy();
    expect(within(details.querySelector("summary")!).getByText(t.theory.figureDone)).toBeTruthy();
  });

  it("moves focus to the result, which stays a heading", () => {
    const { container } = render(<Harness />);
    const details = open(container);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(details.querySelector("form")!);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 3 }));
  });

  it("does not put another device's amount next to this device's answer", () => {
    saveAnswer("football", { day: DAY, qid: question.id, optionId: question.options.find((o) => o.tier === "miss")!.id });
    const { container } = render(<Harness start={applyPlay([], DAY, "best", NOW)} />);
    open(container);
    expect(screen.getByText(t.theory.doneElsewhere(20))).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("drops the choice when the day changes to a different question", () => {
    const { container, rerender } = render(<Harness />);
    open(container);
    fireEvent.click(screen.getByLabelText(best.text));
    rerender(<Harness day="2026-12-07" />);
    expect((screen.getByRole("button", { name: t.theory.lockIn }) as HTMLButtonElement).disabled).toBe(true);
    for (const r of screen.getAllByRole("radio") as HTMLInputElement[]) expect(r.checked).toBe(false);
  });

  it("blocks a second answer: the choices are gone after the first", () => {
    const { container } = render(<Harness />);
    const details = open(container);
    const miss = question.options.find((o) => o.tier === "miss")!;
    fireEvent.click(screen.getByLabelText(miss.text));
    fireEvent.submit(details.querySelector("form")!);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(details.querySelector("form")).toBeNull();
    expect(screen.getByRole("heading", { level: 3 }).textContent).toContain(t.theory.earned(5));
  });

  it("shows the result again after a reload, from what is kept on the device and in the ledger", () => {
    const first = render(<Harness />);
    const details = open(first.container);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(details.querySelector("form")!);
    const ledger = applyPlay([], DAY, "best", NOW);
    first.unmount();
    const again = render(<Harness start={ledger} />);
    open(again.container);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toContain(t.theory.tiers.best);
    expect(screen.getByText(best.why)).toBeTruthy();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("shows Done with the amount, without the explanations, when the ledger has the day from another device", () => {
    const { container } = render(<Harness start={applyPlay([], DAY, "creative", NOW)} />);
    const details = open(container);
    expect(within(details.querySelector("summary")!).getByText(t.theory.figureDone)).toBeTruthy();
    expect(screen.getByText(t.theory.doneElsewhere(30))).toBeTruthy();
    expect(screen.queryByText(best.why)).toBeNull();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("plays again once the ledger no longer has the day (a reset)", () => {
    const first = render(<Harness />);
    const details = open(first.container);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(details.querySelector("form")!);
    first.unmount();
    const again = render(<Harness />);
    open(again.container);
    expect(screen.getAllByRole("radio")).toHaveLength(question.options.length);
  });

  it("nudges toward the player card only when no position is set", () => {
    const none = render(<Harness position={null} />);
    fireEvent.click(none.container.querySelector("summary")!);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(none.container.querySelector("form")!);
    expect(screen.getByText(t.theory.positionNudge)).toBeTruthy();
    none.unmount();
    localStorage.clear();
    const set = render(<Harness position="MID" />);
    fireEvent.click(set.container.querySelector("summary")!);
    fireEvent.click(screen.getByLabelText(best.text));
    fireEvent.submit(set.container.querySelector("form")!);
    expect(screen.queryByText(t.theory.positionNudge)).toBeNull();
  });

  it("drops a choice left over from yesterday when the day changes with the app open", () => {
    const { container, rerender } = render(<Harness />);
    open(container);
    fireEvent.click(screen.getByLabelText(best.text));
    const next = "2026-12-07";
    const tomorrow = pickPlay(next, "beginner", null)!;
    expect(tomorrow.id).not.toBe(question.id);
    rerender(<Harness day={next} />);
    expect((screen.getByRole("button", { name: t.theory.lockIn }) as HTMLButtonElement).disabled).toBe(true);
    for (const r of screen.getAllByRole("radio") as HTMLInputElement[]) expect(r.checked).toBe(false);
    fireEvent.click(screen.getByLabelText(tomorrow.options[0]!.text));
    expect((screen.getByRole("button", { name: t.theory.lockIn }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("keeps the day's question when the player card changes before it is answered, also after a reload", () => {
    const first = pickPlay(DAY, "beginner", null)!;
    expect(pickPlay(DAY, "intermediate", null)!.id, "a level that changes the day's question").not.toBe(first.id);
    const scenario = () => document.querySelector(".theory-scenario")!.textContent;

    const a = render(<Harness level="beginner" />);
    open(a.container);
    expect(scenario()).toContain(first.scenario);
    a.rerender(<Harness level="intermediate" />);
    expect(scenario()).toContain(first.scenario);
    a.unmount();

    const b = render(<Harness level="intermediate" />);
    open(b.container);
    expect(scenario()).toContain(first.scenario);
  });

  it("does not lock a question before the player has a level", () => {
    const expert = pickPlay(DAY, "expert", null)!;
    const scenario = () => document.querySelector(".theory-scenario")!.textContent;
    const a = render(<Harness level={null} />);
    a.rerender(<Harness level="expert" />);
    open(a.container);
    expect(scenario()).toContain(expert.scenario);
  });

  it("forgets the locked question when the level is reset", () => {
    const beginner = pickPlay(DAY, "beginner", null)!;
    const scenario = () => document.querySelector(".theory-scenario")!.textContent;
    const a = render(<Harness level="expert" />);
    a.rerender(<Harness level={null} />);
    a.rerender(<Harness level="beginner" />);
    open(a.container);
    expect(scenario()).toContain(beginner.scenario);
  });

  it("starts a new day with that day's own question", () => {
    const next = "2026-12-07";
    render(<Harness day={DAY} />).unmount();
    const { container } = render(<Harness day={next} />);
    open(container);
    expect(document.querySelector(".theory-scenario")!.textContent).toContain(pickPlay(next, "beginner", null)!.scenario);
  });

  it("names the group by the scenario and the prompt together", () => {
    const { container } = render(<Harness />);
    open(container);
    expect(container.querySelector("fieldset legend")!.textContent).toContain(t.theory.choose);
  });
});
