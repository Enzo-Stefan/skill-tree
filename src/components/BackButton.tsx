import { t } from "../i18n";

/** The arrow at the top of a screen opened from Menu. */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="btn screen-back" aria-label={t.tabs.backToMenu} onClick={onClick}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 6-6 6 6 6" />
      </svg>
    </button>
  );
}
