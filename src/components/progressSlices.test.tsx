// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { saveSessions, setSkillsOn } from "../lib/sessions";
import { useLiftLog } from "./useLiftLog";
import { useResults } from "./useResults";
import { useSessions } from "./useSessions";

beforeEach(() => {
  localStorage.clear();
});

/** Another tab saved something under a key this tree doesn't use. Its storage event reaches every open tab. */
function otherTabSavedUnrelatedKey() {
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "skill-tree:some-other-tree" }));
  });
}

describe("progress slices keep their identity when nothing in them changed", () => {
  it("the lift log", () => {
    const { result } = renderHook(() => useLiftLog(football));
    const before = result.current.log;
    otherTabSavedUnrelatedKey();
    expect(result.current.log).toBe(before);
  });

  it("the test results", () => {
    const { result } = renderHook(() => useResults(football));
    const before = result.current.results;
    otherTabSavedUnrelatedKey();
    expect(result.current.results).toBe(before);
  });

  it("the training sessions", () => {
    const { result } = renderHook(() => useSessions(football));
    const before = result.current.sessions;
    otherTabSavedUnrelatedKey();
    expect(result.current.sessions).toBe(before);
  });

  it("a session saved in another tab still shows up here", () => {
    const { result } = renderHook(() => useSessions(football));
    const skillId = football.skills[0].id;
    saveSessions(football.id, setSkillsOn(football, [], "2026-11-30", [skillId]));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: `skill-tree:${football.id}:sessions` }));
    });
    expect(result.current.sessions.map((s) => s.skillId)).toEqual([skillId]);
  });
});
