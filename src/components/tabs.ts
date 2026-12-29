import { can, FEATURE_STAGE, type Feature } from "../lib/stage";

export type Tab = "train" | "areas" | "progress" | "menu" | "stats" | "plan" | "career" | "leaderboard" | "settings";

export type BarTab = "train" | "progress" | "menu";

export const TABS: BarTab[] = ["train", "progress", "menu"];

export const MENU_SCREENS: Tab[] = ["stats", "plan", "career", "leaderboard", "settings"];

export const isMenuScreen = (tab: Tab): boolean => MENU_SCREENS.includes(tab);

export const barTab = (tab: Tab): BarTab => {
  if (tab === "areas") return "train";
  return TABS.find((bar) => bar === tab) ?? "menu";
};

const GATED: Partial<Record<Tab, Feature>> = { progress: "progress", stats: "progress", plan: "plan", career: "career", leaderboard: "leaderboard" };

export function stageForTab(tab: Tab): number {
  const feature = GATED[tab];
  return feature ? FEATURE_STAGE[feature] : 0;
}

export function visibleTabs(stage: number): BarTab[] {
  return TABS.filter((tab) => can(stage, "progress") || tab !== "progress");
}

export function menuTabs(stage: number, hasLeaderboard: boolean): Tab[] {
  return MENU_SCREENS.filter((tab) => stage >= stageForTab(tab) && (hasLeaderboard || tab !== "leaderboard"));
}

export function unlockedTabs(stage: number, hasLeaderboard: boolean): Tab[] {
  return [...visibleTabs(stage), ...menuTabs(stage, hasLeaderboard)];
}

export function isVisibleTab(tab: Tab, stage: number, hasLeaderboard: boolean): boolean {
  if (tab === "areas") return true;
  return unlockedTabs(stage, hasLeaderboard).includes(tab);
}
