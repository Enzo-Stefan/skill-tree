import type { CSSProperties, ReactNode } from "react";
import type { SkillState } from "../types";
import type { MasteryTier } from "../lib/xp";
import { FOIL_FILL, TIER_PIPS } from "./mastery";

interface Props {
  state: SkillState;
  number: number;
  tier?: MasteryTier;
  /** What an open skill shows in its card: GO, 90', or a play mark. */
  open: ReactNode;
}

/** The face of a skill card: number, silhouette slot, foil edge. Locked skills are a blank outline. */
export function StickerFace({ state, number, tier, open }: Props) {
  const foil = state === "done" && tier ? FOIL_FILL[tier] : 0;
  return (
    <span className="skill-node" aria-hidden="true" data-tier={tier} style={{ "--foil": foil } as CSSProperties}>
      <span className="foil" />
      <span className="card-art">{state === "done" ? <Silhouette /> : state === "locked" ? <LockIcon /> : open}</span>
      <span className="card-no">{number}</span>
      {state === "done" && tier && (
        <span className={`mastery ${tier}`}>
          {Array.from({ length: TIER_PIPS[tier] }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
    </span>
  );
}

/** Stand-in for the move silhouette until the art exists: one neutral figure, in the branch colour. */
function Silhouette() {
  return (
    <svg className="silhouette" viewBox="0 0 24 32" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="6" r="4" />
      <path d="M12 12c4 0 6 2 7 6l1.5 8h-3.2l-1.3-6-1 12h-2l-1-7.5-1 7.5h-2l-1-12-1.3 6H3.5L5 18c1-4 3-6 7-6z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
