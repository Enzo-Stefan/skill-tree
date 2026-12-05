// The shared contract between the data/logic side and the UI side.
// Change this file only after both of you agree.

export interface Branch {
  id: string;
  name: string;
  color: string;
}

export interface Skill {
  id: string;
  branch: string | null;
  name: string;
  logWeight?: boolean;
  requires: string[];
  x: number;
  row: number;
  drill: string;
  video?: string;
  test: string;
  check?: TestCheck;
  routine?: Routine;
  tip: string;
  targets?: Targets;
  big?: boolean;
}

export type PerLevel = Record<string, number>;

export interface RoutineExercise {
  name: string;
  howTo: string;
  sets: PerLevel;
  reps?: PerLevel;
  seconds?: PerLevel;
  restSeconds: number;
}

export interface Routine {
  warmUp: string;
  exercises: RoutineExercise[];
  coolDown: string;
  sessionsPerWeek: number;
  minutes: PerLevel;
  heavy?: boolean;
}

export type TestCheck =
  | { kind: "hits"; needed: number; attempts: number; seconds?: number; perSide?: boolean }
  | { kind: "count"; needed: number; inARow?: boolean; seconds?: number; perSide?: boolean }
  | { kind: "time"; under?: number; tries?: number; reps?: number; perSide?: boolean }
  | { kind: "hold"; seconds: number; perSide?: boolean }
  | { kind: "done" };

export interface Targets {
  text: string;
  values: Record<string, number>;
}

export interface PlayerLevel {
  id: string;
  name: string;
  hint: string;
}

export interface Level {
  at: number;
  name: string;
}

export interface Tree {
  id: string;
  title: string;
  shortName?: string;
  tagline: string;
  branches: Branch[];
  skills: Skill[];
  levels: Level[];
  playerLevels?: PlayerLevel[];
}

export type SkillState = "done" | "available" | "locked";

export type LeaderboardScope = "global" | "continent" | "hemisphere" | "country";

export type Continent = "AF" | "AS" | "EU" | "NA" | "SA" | "OC";

export type Hemisphere = "N" | "S";

export interface LeaderboardProfile {
  displayName: string;
  countryCode: string | null;
  hemisphere: Hemisphere | null;
  leaderboardOptIn: boolean;
}

export interface LeaderboardRow {
  rank: number;
  rowKey: string;
  displayName: string;
  countryCode: string | null;
  skills: number;
  levelStep: number;
  bestSprint: number | null;
  isMe: boolean;
}
