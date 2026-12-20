export type Tab = "train" | "areas" | "progress" | "menu" | "plan" | "career" | "leaderboard" | "settings";

export type BarTab = "train" | "progress" | "menu";

export const TABS: BarTab[] = ["train", "progress", "menu"];

export const MENU_SCREENS: Tab[] = ["plan", "career", "leaderboard", "settings"];

export const isMenuScreen = (tab: Tab): boolean => MENU_SCREENS.includes(tab);

export const barTab = (tab: Tab): BarTab => {
  if (tab === "areas") return "train";
  return TABS.find((bar) => bar === tab) ?? "menu";
};
