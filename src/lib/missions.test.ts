import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { exerciseDifficulty, exerciseMinutes, minutesInText, missionDifficulty, sessionEstimate } from "./missions";

const lv = (a: number, b: number, c: number, d: number) => ({ beginner: a, intermediate: b, advanced: c, expert: d });

describe("estimated time", () => {
  it("adds the sets and the rest between them, and counts reps at 3 seconds each", () => {
    // 3 sets x 10 reps x 3 s = 90 s, plus 2 rests of 45 s = 180 s = 3 minutes
    expect(exerciseMinutes({ name: "x", howTo: "", sets: lv(3, 3, 3, 3), reps: lv(10, 10, 10, 10), restSeconds: 45 }, "beginner")).toBe(3);
  });

  it("uses the seconds of a timed set and rounds up to a whole minute", () => {
    // 4 sets x 60 s + 3 rests x 30 s = 330 s -> 6 minutes
    expect(exerciseMinutes({ name: "x", howTo: "", sets: lv(4, 4, 4, 4), seconds: lv(60, 60, 60, 60), restSeconds: 30 }, "beginner")).toBe(6);
  });

  it("grows with the level when the routine's numbers do", () => {
    const ex = { name: "x", howTo: "", sets: lv(2, 3, 4, 5), reps: lv(10, 12, 15, 20), restSeconds: 30 };
    const [b, e] = [exerciseMinutes(ex, "beginner"), exerciseMinutes(ex, "expert")];
    expect(e).toBeGreaterThan(b);
  });

  it("is at least one minute, even for a single quick set", () => {
    expect(exerciseMinutes({ name: "x", howTo: "", sets: lv(1, 1, 1, 1), reps: lv(1, 1, 1, 1), restSeconds: 0 }, "beginner")).toBe(1);
  });

  it("reads minutes out of a warm-up text", () => {
    expect(minutesInText("5 minutes: easy jog")).toBe(5);
    expect(minutesInText("5 to 8 minutes: easy walk")).toBe(5);
    expect(minutesInText("8 minutes: jog")).toBe(8);
    expect(minutesInText("Just stretch")).toBe(5);
  });
});

describe("difficulty labels", () => {
  it("labels an exercise by its time", () => {
    expect([exerciseDifficulty(2), exerciseDifficulty(4), exerciseDifficulty(7), exerciseDifficulty(8), exerciseDifficulty(15)]).toEqual(["easy", "medium", "medium", "hard", "hard"]);
  });

  it("labels a mission by its time, and a heavy session is at least medium", () => {
    expect([missionDifficulty(15, false), missionDifficulty(20, false), missionDifficulty(30, false), missionDifficulty(50, false)]).toEqual(["easy", "easy", "medium", "hard"]);
    expect([missionDifficulty(21, false), missionDifficulty(35, false), missionDifficulty(36, false)]).toEqual(["medium", "medium", "hard"]);
    expect(missionDifficulty(15, true)).toBe("medium");
    expect(missionDifficulty(50, true)).toBe("hard");
  });
});

describe("sessionEstimate", () => {
  const routine = football.skills.find((s) => s.id === "bc1")!.routine!;

  it("adds the warm-up, every exercise and the cool-down, and labels the total", () => {
    const est = sessionEstimate(routine, "beginner");
    const sum = minutesInText(routine.warmUp) + routine.exercises.reduce((n, ex) => n + exerciseMinutes(ex, "beginner"), 0) + minutesInText(routine.coolDown);
    expect(est.minutes).toBe(sum);
    expect(est.difficulty).toBe(missionDifficulty(sum, Boolean(routine.heavy)));
  });

  it("grows with the level and a heavy session is at least medium", () => {
    expect(sessionEstimate(routine, "expert").minutes).toBeGreaterThanOrEqual(sessionEstimate(routine, "beginner").minutes);
    expect(sessionEstimate(routine, "beginner", true).difficulty).not.toBe("easy");
  });
});
