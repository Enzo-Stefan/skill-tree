import { menuTabs, type Tab } from "./tabs";
import { MAX_STAGE } from "../lib/stage";
import { t } from "../i18n";

interface Props {
  showLeaderboard: boolean;
  stage?: number;
  fresh?: Tab[];
  onOpen: (tab: Tab) => void;
}

export function MenuScreen({ showLeaderboard, stage = MAX_STAGE, fresh = [], onOpen }: Props) {
  const labels: Partial<Record<Tab, string>> = { stats: t.tabs.stats, plan: t.tabs.plan, career: t.career.career, leaderboard: t.leaderboard.title, settings: t.tabs.settings };
  const items = menuTabs(stage, showLeaderboard).map((tab) => ({ tab, label: labels[tab] ?? tab }));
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
              {fresh.includes(item.tab) && (
                <>
                  <span className="tabbar-new" aria-hidden="true" />
                  <span className="sr-only">{t.tabs.new}</span>
                </>
              )}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
