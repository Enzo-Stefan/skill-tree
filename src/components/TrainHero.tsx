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
          {stats && stats.streakWeeks > 0 && <span className="hero-pill">{t.hero.streak(stats.streakWeeks)}</span>}
        </div>
      </div>
      <p className="hero-next">
        {t.tree.nextUp}
        <strong>{skill.name}</strong>
      </p>
      <div className="hero-actions">
        <button type="button" className="btn primary chooser-continue" data-skill-id={skill.id} aria-label={t.chooser.continue(skill.name)} onClick={onStart}>
          {t.hero.start}
        </button>
        <button type="button" className="link-btn" onClick={onAllSkills}>
          {t.hero.allSkills}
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
function Tile({ x, y, s, e, fill, side, icon, soft }: { x: number; y: number; s: number; e: number; fill: string; side: string; icon: "tick" | "play" | "lock"; soft?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} filter={soft ? `url(#hero-${soft})` : "url(#hero-drop)"}>
      <rect y={e} width={s} height={s} rx={s * 0.28} fill={side} />
      <rect width={s} height={s} rx={s * 0.28} fill={`url(#hero-${fill})`} />
      <g transform={`translate(${s * 0.27} ${s * 0.27}) scale(${(s * 0.46) / 24})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {icon === "tick" && <path d="M20 6 9 17l-5-5" stroke="#000000" strokeWidth="3.4" />}
        {icon === "play" && <path d="M8 5v14l11-7z" fill="#b8ff2f" />}
        {icon === "lock" && <path d={LOCK} stroke="#77776f" strokeWidth="2.2" />}
      </g>
    </g>
  );
}

function TreeArt() {
  return (
    <svg viewBox="0 0 210 290" focusable="false">
      <defs>
        <radialGradient id="hero-disc" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#dcff94" />
          <stop offset="0.55" stopColor="#b8ff2f" />
          <stop offset="1" stopColor="#86c90f" />
        </radialGradient>
        <linearGradient id="hero-lime" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#e2ffa3" />
          <stop offset="0.45" stopColor="#b8ff2f" />
          <stop offset="1" stopColor="#8fd414" />
        </linearGradient>
        <linearGradient id="hero-ink" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#3a3a3e" />
          <stop offset="0.65" stopColor="#0c0c0e" />
        </linearGradient>
        <linearGradient id="hero-pale" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9d8d1" />
        </linearGradient>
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
      <circle cx="105" cy="138" r="102" fill="url(#hero-disc)" />
      <g fill="none" stroke="#000000" strokeLinecap="round">
        <path d="M104 208C104 170 52 176 52 138M104 208C104 170 160 176 160 134" strokeWidth="6" />
        <path d="M52 136C52 100 88 104 88 76M160 134C160 96 138 92 140 62" strokeWidth="3.5" opacity="0.45" />
      </g>
      <Tile x={74} y={52} s={32} e={4} fill="pale" side="#8a8a83" icon="lock" soft="far" />
      <Tile x={127} y={40} s={27} e={3} fill="pale" side="#8a8a83" icon="lock" soft="farther" />
      <Tile x={24} y={108} s={56} e={7} fill="lime" side="#5c8a0c" icon="tick" />
      <Tile x={136} y={108} s={48} e={6} fill="pale" side="#8a8a83" icon="lock" />
      <Tile x={66} y={166} s={76} e={10} fill="ink" side="#000000" icon="play" />
    </svg>
  );
}
