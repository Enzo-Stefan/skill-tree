import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { hasChooserIcon } from "./chooserIcons";

describe("chooser icons", () => {
  it.each([football, weights])("has its own icon for $id and every one of its branches", (tree) => {
    expect(hasChooserIcon(tree.id)).toBe(true);
    for (const branch of tree.branches) expect(hasChooserIcon(branch.id), `${tree.id}/${branch.id}`).toBe(true);
  });
});
