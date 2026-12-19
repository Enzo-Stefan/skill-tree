import type { CSSProperties } from "react";
import type { Tree } from "../types";
import { ringFraction } from "./progressRing";
import { t } from "../i18n";

interface Props {
  tree: Tree;
  done: Set<string>;
  activeId: string | null;
  onChange: (branchId: string) => void;
  /** An extra last button for the skills that belong to no branch. */
  ends?: string;
}

function Ring({ done, total }: { done: number; total: number }) {
  const length = 2 * Math.PI * 10;
  return (
    <svg className="branch-ring" viewBox="0 0 26 26" aria-hidden="true">
      <circle className="ring-track" cx="13" cy="13" r="10" />
      {ringFraction(done, total) > 0 && (
        <circle className="ring-arc" cx="13" cy="13" r="10" strokeDasharray={`${ringFraction(done, total) * length} ${length}`} />
      )}
      <circle className="ring-dot" cx="13" cy="13" r="3.5" />
    </svg>
  );
}

export function BranchTabs({ tree, done, activeId, onChange, ends }: Props) {
  const loose = ends ? tree.skills.filter((s) => s.branch === null) : [];
  return (
    <div className="branch-tabs" role="group" aria-label={t.branchTabs.label}>
      {tree.branches.map((b) => {
        const skills = tree.skills.filter((s) => s.branch === b.id);
        const count = skills.filter((s) => done.has(s.id)).length;
        const active = b.id === activeId;
        return (
          <button
            key={b.id}
            type="button"
            className={`branch-tab${active ? " active" : ""}`}
            style={{ "--c": b.color } as CSSProperties}
            aria-current={active || undefined}
            onClick={() => onChange(b.id)}
          >
            <Ring done={count} total={skills.length} />
            {b.name}
            <span className="branch-tab-count">
              {count}/{skills.length}
            </span>
          </button>
        );
      })}
      {ends && loose.length > 0 && (
        <button type="button" className={`branch-tab${activeId === ends ? " active" : ""}`} aria-current={activeId === ends || undefined} onClick={() => onChange(ends)}>
          {t.areas.albumEnds}
        </button>
      )}
    </div>
  );
}
