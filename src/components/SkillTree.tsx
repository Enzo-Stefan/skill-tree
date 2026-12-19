import type { CSSProperties } from "react";
import type { Skill, SkillState } from "../types";
import { StickerFace } from "./StickerFace";
import type { MasteryTier } from "../lib/xp";
import type { Effect } from "./treeView";
import { t } from "../i18n";

interface ItemProps {
  skill: Skill;
  state: SkillState;
  layout: "card" | "row";
  color: string;
  selected: boolean;
  next: boolean;
  effect?: Effect;
  tier?: MasteryTier;
  number: number;
  sub: string;
  onSelect: (id: string) => void;
}

export function SkillItem({ skill, state, layout, color, selected, next, effect, tier, number, sub, onSelect }: ItemProps) {
  const classes = ["skill", layout, state, selected && "selected", next && "next", skill.big && "big", effect && `fx-${effect}`];
  return (
    <button
      type="button"
      className={classes.filter(Boolean).join(" ")}
      style={{ "--c": color } as CSSProperties}
      onClick={() => onSelect(skill.id)}
      data-skill-id={skill.id}
      aria-label={t.tree.nodeLabel(skill.name, sub, next)}
      aria-current={selected ? "true" : undefined}
    >
      <StickerFace state={state} number={number} tier={tier} open={tileLabel(skill)} />
      <span className="skill-text">
        <span className="skill-name">{skill.name}</span>
        {layout === "row" && <span className="skill-sub">{sub}</span>}
      </span>
      {next && <span className="skill-badge">{t.tree.nextUp}</span>}
    </button>
  );
}

function tileLabel(s: Skill) {
  if (s.big) return t.tree.finalTile;
  if (s.requires.length === 0) return t.tree.startTile;
  return <PlayIcon />;
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.5 5.5v13l10-6.5z" />
    </svg>
  );
}
