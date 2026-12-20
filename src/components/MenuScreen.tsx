import type { Tab } from "./tabs";
import { t } from "../i18n";

interface Props {
  showLeaderboard: boolean;
  onOpen: (tab: Tab) => void;
}

export function MenuScreen({ showLeaderboard, onOpen }: Props) {
  const items: { tab: Tab; label: string }[] = [
    { tab: "plan", label: t.tabs.plan },
    { tab: "career", label: t.career.career },
    ...(showLeaderboard ? [{ tab: "leaderboard" as const, label: t.leaderboard.title }] : []),
    { tab: "settings", label: t.tabs.settings },
  ];
  return (
    <section className="screen menu-screen" aria-labelledby="menu-title">
      <div className="screen-head">
        <h1 className="screen-title" id="menu-title">{t.tabs.menu}</h1>
      </div>
      <ul className="menu-list">
        {items.map((item) => (
          <li key={item.tab}>
            <button type="button" className="menu-item" data-tab={item.tab} onClick={() => onOpen(item.tab)}>
              <span>{item.label}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
