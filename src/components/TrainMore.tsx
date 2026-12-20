import type { Skill, Tree } from "../types";
import type { WeekPlan } from "../lib/plan";
import type { XpState } from "../lib/useXp";
import type { SessionEntry } from "../lib/sessions";
import { levelInfo } from "../lib/progress";
import { daysThisWeek, weekNudge } from "../lib/streak";
import { t } from "../i18n";
import { Dashboard } from "./Dashboard";
import { Disclosure } from "./Disclosure";
import { PracticeBar, TrainedButton } from "./PracticeBar";

interface Props {
  tree: Tree;
  xp: XpState;
  done: Set<string>;
  plan: WeekPlan;
  ticks: Set<string>;
  sessions: SessionEntry[];
  today: string;
  suggested: Skill | null;
  hasLevels: boolean;
  playerLevelId: string | null;
  practiceDays: string[];
  streakSince: string | null;
  streak: number;
  trainedToday: boolean;
  treeName: string;
  open: boolean;
  onToggleMore: (open: boolean) => void;
  onToggleTrained: () => void;
  onOpenAreas: () => void;
  onOpenToday: () => void;
  onOpenSkill: (skill: Skill) => void;
}

export function TrainMore({ tree, xp, done, plan, ticks, sessions, today, suggested, hasLevels, playerLevelId, practiceDays, streakSince, streak, trainedToday, treeName, open, onToggleMore, onToggleTrained, onOpenAreas, onOpenToday, onOpenSkill }: Props) {
  return (
<div className="train-more">
      <Disclosure title={t.chooser.more} group open={open} onToggle={onToggleMore}>
        <div className="switcher">
          <div className="area-row">
            <button type="button" className="area-pill" aria-label={t.areas.change(treeName)} onClick={onOpenAreas}>
              {treeName}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </div>
        </div>
        <Dashboard
          tree={tree}
          xp={xp}
          done={done}
          plan={plan}
          ticks={ticks}
          sessions={sessions}
          today={today}
          rank={levelInfo(tree.levels, done.size).current.name}
          suggested={suggested}
          onOpenToday={onOpenToday}
          nudge={hasLevels && playerLevelId ? weekNudge(practiceDays, streakSince, today) : null}
          practice={
            hasLevels &&
            playerLevelId && (
              <PracticeBar
                daysThisWeek={daysThisWeek(practiceDays, today)}
                days={practiceDays}
                today={today}
                streak={streak}
              />
            )
          }
          trainButton={hasLevels && playerLevelId && <TrainedButton trainedToday={trainedToday} onToggle={onToggleTrained} />}
          onOpenSkill={onOpenSkill}
        />
      </Disclosure>
    </div>
  );
}
