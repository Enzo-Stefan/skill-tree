import { describe, expect, it } from "vitest";
import { trees } from "../data";
import { hasChooserIcon } from "./chooserIcons";

describe("chooser icons", () => {
  it.each(trees)("has its own icon for $id and every one of its branches", (tree) => {
    expect(hasChooserIcon(tree.id)).toBe(true);
    for (const branch of tree.branches) expect(hasChooserIcon(branch.id), `${tree.id}/${branch.id}`).toBe(true);
  });
});
