/** Where the Train chooser is, kept in history.state so browser and phone Back walk the steps.
 *  No value means the first step. `branch: null` is the "Which part?" list. */
export interface TrainNav {
  tree: string;
  branch: string | null;
  /** This entry was pushed on top of the previous step, so Back can simply go back. */
  pushed?: boolean;
  depth?: number;
}

export function readTrainNav(state: unknown): TrainNav | null {
  const nav = (state as { train?: TrainNav } | null)?.train;
  return nav && typeof nav.tree === "string" ? nav : null;
}

/** The history.state for a chooser step. Sheet and page marks belong to the entry being left, so drop them. */
export function trainState(state: unknown, train: TrainNav | null) {
  return { ...(state as object | null), skillSheet: false, skillPage: false, pageDepth: 0, train };
}
