import type { Celebration } from "../lib/celebration";
import { t } from "../i18n";
import "../celebration.css";

const RAYS = 10;

/**
 * The larger moment for a completed branch or a new rank. Only to be seen: it takes no taps or focus,
 * and is hidden from screen readers because the toast already says the same.
 */
export function CelebrationBurst({ celebration }: { celebration: Celebration }) {
  const { branch, rank } = celebration;
  if (!branch && !rank) return null;
  return (
    <div className="celebration" aria-hidden="true">
      <div className="celebration-card">
        <div className="celebration-rays">
          {Array.from({ length: RAYS }, (_, i) => (
            <span key={i} style={{ transform: `rotate(${(360 / RAYS) * i}deg)` }}>
              <i />
            </span>
          ))}
        </div>
        {rank && (
          <p>
            <span className="celebration-label">{t.celebration.rank}</span>
            <strong>{rank}</strong>
          </p>
        )}
        {branch && (
          <p>
            <span className="celebration-label">{t.celebration.branch}</span>
            <strong>{branch}</strong>
          </p>
        )}
      </div>
    </div>
  );
}
