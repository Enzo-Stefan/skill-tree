import { PRACTICE_DAYS_PER_WEEK, type DayKey } from "../lib/streak";
import { t } from "../i18n";
import { WeekDots } from "./WeekDots";

interface Props {
  daysThisWeek: number;
  /** Every day the player trained, for the week's dots. */
  days: DayKey[];
  today: DayKey;
  streak: number;
}

export function PracticeBar({ daysThisWeek, days, today, streak }: Props) {
  return (
    <section className="card practice" aria-label={t.practice.label}>
      <div className="practice-main">
        <p>
          {t.practice.thisWeek} <strong>{t.practice.days(daysThisWeek, PRACTICE_DAYS_PER_WEEK)}</strong> {t.practice.trainingDays}
          <span className="practice-sep" aria-hidden="true"> · </span>
          {t.practice.streak} <strong>{t.practice.weeks(streak)}</strong>
        </p>
        <WeekDots days={days} today={today} />
      </div>
    </section>
  );
}

export function TrainedButton({ trainedToday, onToggle }: { trainedToday: boolean; onToggle: () => void }) {
  return (
    <button className="btn" type="button" aria-pressed={trainedToday} onClick={onToggle}>
      {trainedToday ? t.practice.trained : t.practice.train}
    </button>
  );
}
