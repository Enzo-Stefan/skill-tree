import { football } from "./football";
import { weights } from "./weights";
import { footballEs } from "./es/football";
import { weightsEs } from "./es/weights";
import { translateTree, type TreeTranslation } from "../lib/translate";
import type { Tree } from "../types";
import type { UpcomingTree } from "../lib/activeTree";

export const trees: Tree[] = [football, weights];

export const upcomingTrees: UpcomingTree[] = [];

export const translations: Record<string, Record<string, TreeTranslation>> = {
  es: { football: footballEs, weights: weightsEs },
};

export function treesIn(language: string): Tree[] {
  const forLanguage = translations[language.toLowerCase().split("-")[0]];
  return trees.map((tree) => translateTree(tree, forLanguage?.[tree.id]));
}
