// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { football } from "../data/football";
import { SkillTree } from "./SkillTree";

// Resize callbacks are collected so a test can fire them on purpose.
let resizeCallbacks: Array<() => void> = [];
// Animation frames are queued, not run, so a test decides when a frame happens.
let frames: Map<number, FrameRequestCallback>;
let nextFrame = 1;

function flushFrames() {
  for (const [id, cb] of [...frames]) {
    frames.delete(id);
    cb(0);
  }
}

class FakeResizeObserver {
  constructor(callback: () => void) {
    resizeCallbacks.push(callback);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  resizeCallbacks = [];
  frames = new Map();
  nextFrame = 1;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    const id = nextFrame++;
    frames.set(id, cb);
    return id;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    frames.delete(id);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const available = football.skills.find((s) => s.requires.length === 0)!;

function renderMap(done: Set<string>) {
  return render(
    <SkillTree tree={football} done={done} selectedId="" onSelect={vi.fn()} branchId={null} phone={false} nextId={null} scrollTo={null} />,
  );
}

/** How many skill nodes have had their screen position read since the last reset. */
function nodeReads(spy: { mock: { contexts: unknown[] } }) {
  return spy.mock.contexts.filter((el) => el instanceof Element && el.classList.contains("skill-node")).length;
}

describe("SkillTree connectors", () => {
  it("toggling a skill does not measure the skills again", () => {
    const view = renderMap(new Set());
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    expect(nodeReads(spy)).toBe(0);
    spy.mockClear();
    act(() => {
      view.rerender(
        <SkillTree tree={football} done={new Set([available.id])} selectedId="" onSelect={vi.fn()} branchId={null} phone={false} nextId={null} scrollTo={null} />,
      );
    });
    flushFrames();
    expect(nodeReads(spy)).toBe(0);
  });

  it("a burst of resize callbacks measures once, on the next frame", () => {
    renderMap(new Set());
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    spy.mockClear();
    act(() => {
      for (let i = 0; i < 5; i++) resizeCallbacks.forEach((cb) => cb());
    });
    expect(nodeReads(spy)).toBe(0);
    const oneMeasure = nodeReads(spy);
    act(() => flushFrames());
    const perPass = nodeReads(spy) - oneMeasure;
    expect(perPass).toBeGreaterThan(0);
    expect(nodeReads(spy)).toBe(perPass);
  });

  it("a frame still pending when the tree leaves the page is dropped", () => {
    const view = renderMap(new Set());
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    spy.mockClear();
    act(() => resizeCallbacks.forEach((cb) => cb()));
    view.unmount();
    flushFrames();
    expect(nodeReads(spy)).toBe(0);
  });
});
