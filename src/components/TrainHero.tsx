import type { Skill, Tree } from "../types";
import { t } from "../i18n";

/** Numbers shown under the hero. */
export interface HeroStats {
  xp: number;
  daysThisWeek: number;
  streakWeeks: number;
}

interface Props {
  tree: Tree;
  done: Set<string>;
  skill: Skill;
  stats?: HeroStats;
  onStart: () => void;
  onAllSkills: () => void;
}

/** The top of Train for a player who has started: the next skill, one button, and a layered skill tree. */
export function TrainHero({ tree, done, skill, stats, onStart, onAllSkills }: Props) {
  const branch = tree.branches.find((b) => b.id === skill.branch);
  const numbers = [
    { label: t.hero.skills, value: `${done.size}/${tree.skills.length}` },
    ...(stats ? [{ label: t.hero.xp, value: String(stats.xp) }, { label: t.hero.week, value: String(stats.daysThisWeek) }] : []),
    ...(stats && stats.streakWeeks > 0 ? [{ label: t.hero.streak, value: String(stats.streakWeeks) }] : []),
  ];
  return (
    <section className="hero-train" aria-labelledby="hero-title">
      <p className="hero-eyebrow">
        {tree.shortName ?? tree.title}
        {branch && ` · ${branch.name}`}
      </p>
      <div className="hero-top">
        <h2 id="hero-title" className="hero-title">
          {t.hero.title} <span className="hero-mark">{t.hero.titleMark}</span>
        </h2>
        <div className="hero-art">
          {/* A shortcut for a tap on the picture; the button below does the same for keyboards and screen readers. */}
          <div aria-hidden="true" onClick={onStart}>
            <TreeArt />
          </div>
        </div>
      </div>
      <p id="hero-next" className="hero-next">
        {t.tree.nextUp}{" "}
        <strong>{skill.name}</strong>
      </p>
      <div className="hero-actions">
        <button type="button" className="btn primary chooser-continue" data-skill-id={skill.id} aria-describedby="hero-next" onClick={onStart}>
          {t.hero.start}
        </button>
        <button type="button" className="link-btn" onClick={onAllSkills}>
          {t.hero.browse}
        </button>
      </div>
      <dl className="hero-stats">
        {numbers.map((n) => (
          <div key={n.label}>
            <dt>{n.label}</dt>
            <dd>{n.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const LOCK = "M7 11h10v8H7zM9 11V8a3 3 0 0 1 6 0v3";

/** A raised tile: its side, then its face. `s` is the size, `e` how far it stands up. */
function Tile({ x, y, s, e, fill, icon, soft }: { x: number; y: number; s: number; e: number; fill: string; icon: "tick" | "play" | "lock"; soft?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} filter={soft ? `url(#hero-${soft})` : "url(#hero-drop)"}>
      {/* A black tile hangs below the circle, so on the black page it needs an edge of its own. */}
      {fill === "#000000" && <rect width={s} height={s + e} rx={s * 0.28} fill="none" stroke="#b8ff2f" strokeWidth="3" />}
      <rect y={e} width={s} height={s} rx={s * 0.28} fill="#000000" />
      <rect width={s} height={s} rx={s * 0.28} fill={fill} />
      <g transform={`translate(${s * 0.27} ${s * 0.27}) scale(${(s * 0.46) / 24})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {icon === "tick" && <path d="M20 6 9 17l-5-5" stroke="#000000" strokeWidth="3.4" />}
        {icon === "play" && <path d="M8 5v14l11-7z" fill="#b8ff2f" />}
        {icon === "lock" && <path d={LOCK} stroke="#000000" strokeOpacity="0.45" strokeWidth="2.2" />}
      </g>
    </g>
  );
}

function TreeArt() {
  return (
    <svg viewBox="0 0 210 290" focusable="false">
      <defs>
        <filter id="hero-drop" x="-60%" y="-60%" width="220%" height="240%">
          <feDropShadow dx="0" dy="12" stdDeviation="9" floodOpacity="0.35" />
        </filter>
        <filter id="hero-far" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <filter id="hero-farther" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>
      <circle cx="105" cy="138" r="102" fill="#b8ff2f" />
      <g fill="none" stroke="#000000" strokeLinecap="round">
        <path d="M104 208C104 170 52 176 52 138M104 208C104 170 160 176 160 134" strokeWidth="6" />
        <path d="M52 136C52 100 88 104 88 76M160 134C160 96 138 92 140 62" strokeWidth="3.5" opacity="0.45" />
      </g>
      <Tile x={74} y={52} s={32} e={4} fill="#ffffff" icon="lock" soft="far" />
      <Tile x={127} y={40} s={27} e={3} fill="#ffffff" icon="lock" soft="farther" />
      <Tile x={24} y={108} s={56} e={7} fill="#b8ff2f" icon="tick" />
      <Tile x={136} y={108} s={48} e={6} fill="#ffffff" icon="lock" />
      <Tile x={66} y={166} s={76} e={10} fill="#000000" icon="play" />
    </svg>
  );
}
