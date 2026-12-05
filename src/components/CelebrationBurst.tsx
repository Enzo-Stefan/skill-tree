import type { Celebration } from "../lib/celebration";
import { t } from "../i18n";
import "../celebration.css";

const RAYS = 10;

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
