import { Wordmark } from "./Wordmark";
import type { CSSProperties } from "react";
import { t } from "../i18n";
import { TABS, type BarTab, type Tab } from "./tabs";

export type { Tab, BarTab };

interface Props {
  active: BarTab;
  tabs?: BarTab[];
  fresh?: BarTab[];
  onChange: (tab: Tab) => void;
  rank: string;
  summary: string[];
}

export function TabBar({ active, tabs = TABS, fresh = [], onChange, rank, summary }: Props) {
  return (
    <nav className="tabbar" aria-label={t.tabs.label} style={{ "--tab-count": tabs.length } as CSSProperties}>
      <span className="tabbar-brand"><img className="tabbar-mark" src="/logo-mark.svg" alt="" width="32" height="32" /><Wordmark /></span>
      <span className="tabbar-glass" aria-hidden="true" style={{ "--tab-index": tabs.indexOf(active) } as CSSProperties} />
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          className="tabbar-item"
          data-tab={tab}
          aria-current={tab === active ? "page" : undefined}
          onClick={() => onChange(tab)}
        >
          <TabIcon tab={tab} />
          <span>{t.tabs[tab]}</span>
          {fresh.includes(tab) && (
            <>
              <span className="tabbar-new" aria-hidden="true" />
              <span className="sr-only">{t.tabs.new}</span>
            </>
          )}
        </button>
      ))}
      <div className="tabbar-summary">
        <span className="tabbar-rank">{rank}</span>
        {summary.map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </div>
    </nav>
  );
}

function TabIcon({ tab }: { tab: BarTab }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (tab === "train") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    );
  }
  if (tab === "progress") {
    return (
      <svg {...common}>
        <path d="M4 20V10" />
        <path d="M10 20V4" />
        <path d="M16 20v-7" />
        <path d="M22 20H2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}
