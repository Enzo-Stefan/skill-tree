import type { CSSProperties } from "react";
import type { Branch } from "../types";

export function branchStyle(branch: Branch | undefined, fallback = "var(--fg-2)"): CSSProperties {
  return { "--c": branch?.color ?? fallback, "--c-dl": branch?.lightness ?? 0 } as CSSProperties;
}
