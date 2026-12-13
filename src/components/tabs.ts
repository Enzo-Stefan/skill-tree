import { can, FEATURE_STAGE, type Feature } from "../lib/stage";

export type Tab = "train" | "areas" | "plan" | "progress" | "settings";

export const TABS: Tab[] = ["train", "areas", "plan", "progress", "settings"];

const GATED: Partial<Record<Tab, Feature>> = { plan: "plan", progress: "progress" };

export function stageTab(stage: number): Tab {
  return stage === 2 ? "plan" : "progress";
}

export function visibleTabs(stage: number): Tab[] {
  return TABS.filter((tab) => {
    const feature = GATED[tab];
    return !feature || can(stage, feature);
  });
}

export function stageForTab(tab: Tab): number {
  const feature = GATED[tab];
  return feature ? FEATURE_STAGE[feature] : 0;
}
