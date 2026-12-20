// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { useTrainNav } from "./useTrainNav";

const branch = football.branches[0].id;
const other = football.branches[1].id;

function setup(link: { skillId: string } | null = null) {
  const o = {
    chooseBranch: vi.fn(),
    select: vi.fn(),
    setSelectedId: vi.fn(),
    setSheetOpen: vi.fn(),
    switchToTree: vi.fn(async () => {}),
  };
  const hook = renderHook(() =>
    useTrainNav({ tree: football, link, done: new Set(), selectedId: "x", ...o }),
  );
  return { ...hook, ...o };
}

beforeEach(() => window.history.replaceState(null, ""));
afterEach(cleanup);

describe("useTrainNav", () => {
  it("starts on the first step with no history entry", () => {
    const { result } = setup();
    expect(result.current.nav).toBeNull();
    expect(result.current.stepHere).toBeNull();
  });

  it("starts on the part of a linked skill", () => {
    const skill = football.skills.find((s) => s.branch === branch)!;
    const { result } = setup({ skillId: skill.id });
    expect(result.current.nav).toMatchObject({ tree: football.id, branch });
  });

  it("opening a part pushes the parts list and then the part, so Back walks both", () => {
    const push = vi.spyOn(window.history, "pushState");
    const { result, chooseBranch, setSelectedId } = setup();
    act(() => result.current.openPart(branch));
    expect(chooseBranch).toHaveBeenCalledWith(branch);
    expect(setSelectedId).toHaveBeenCalled();
    expect(push).toHaveBeenCalledTimes(2);
    expect(result.current.nav).toMatchObject({ branch, pushed: true, depth: 2 });
    push.mockRestore();
  });

  it("switches between parts by replacing the entry instead of pushing another", () => {
    const { result } = setup();
    act(() => result.current.openPart(branch));
    const push = vi.spyOn(window.history, "pushState");
    act(() => result.current.openPart(other));
    expect(push).not.toHaveBeenCalled();
    expect(result.current.nav?.branch).toBe(other);
    expect(result.current.nav?.depth).toBe(2);
    push.mockRestore();
  });

  it("does nothing when the same part is opened again", () => {
    const { result } = setup();
    act(() => result.current.openStep(branch));
    const push = vi.spyOn(window.history, "pushState");
    act(() => result.current.openStep(branch));
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });

  it("showSkill opens the skill's part and selects it, or the parts list for a shared skill", () => {
    const { result, select } = setup();
    const inPart = football.skills.find((s) => s.branch === branch)!;
    act(() => result.current.showSkill(inPart));
    expect(result.current.nav?.branch).toBe(branch);
    expect(select).toHaveBeenCalledWith(inPart.id);
    const shared = football.skills.find((s) => s.branch === null)!;
    act(() => result.current.showSkill(shared));
    expect(result.current.nav?.branch).toBeNull();
    expect(select).toHaveBeenLastCalledWith(shared.id);
  });

  it("goes back through history for a pushed entry", () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = setup();
    act(() => result.current.openPart(branch));
    act(() => result.current.stepBack());
    expect(back).toHaveBeenCalledTimes(1);
    back.mockRestore();
  });

  it("steps back in place over an entry that was not pushed", () => {
    const skill = football.skills.find((s) => s.branch === branch)!;
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result, setSheetOpen } = setup({ skillId: skill.id });
    act(() => result.current.stepBack());
    expect(back).not.toHaveBeenCalled();
    expect(result.current.nav).toMatchObject({ branch: null });
    act(() => result.current.stepBack());
    expect(result.current.nav).toBeNull();
    expect(setSheetOpen).toHaveBeenCalledWith(false);
    back.mockRestore();
  });

  it("picking the current area opens its parts, and another area starts switching", () => {
    const { result, switchToTree } = setup();
    act(() => result.current.pickArea(football.id));
    expect(result.current.nav).toMatchObject({ tree: football.id, branch: null });
    act(() => result.current.pickArea("weights"));
    expect(result.current.switching).toBe("weights");
    expect(switchToTree).toHaveBeenCalledWith("weights");
    expect(result.current.stepHere).toBeNull();
  });
});
