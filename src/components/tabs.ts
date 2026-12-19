export type Tab = "train" | "areas" | "progress" | "menu" | "plan" | "career" | "leaderboard" | "settings";

export type BarTab = "train" | "progress" | "menu";

export const TABS: BarTab[] = ["train", "progress", "menu"];

export const barTab = (tab: Tab): BarTab => {
  if (tab === "areas") return "train";
  return TABS.find((bar) => bar === tab) ?? "menu";
};
