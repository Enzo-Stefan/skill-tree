export type Tab = "areas" | "train" | "progress" | "menu" | "plan" | "career" | "leaderboard" | "settings";

export type BarTab = "areas" | "progress" | "menu";

export const TABS: BarTab[] = ["areas", "progress", "menu"];

export const barTab = (tab: Tab): BarTab => {
  if (tab === "train") return "areas";
  return TABS.find((bar) => bar === tab) ?? "menu";
};
