import { useState, type FormEvent } from "react";
import { OWN_XP, OWN_XP_ENTRIES } from "../data/xp";
import { OWN_DESCRIPTION_MAX, OWN_LIVE_MAX, OWN_TITLE_MAX } from "../lib/ownAchievements";
import type { OwnAchievementsState } from "../lib/useOwnAchievements";
import { t } from "../i18n";

function limit(previous: string, next: string, max: number) {
  const chars = Array.from(next);
  if (chars.length <= max) return next;
  return Array.from(previous).length >= max ? previous : chars.slice(0, max).join("");
}

export function OwnAchievements({ own }: { own: OwnAchievementsState }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [undescribed, setUndescribed] = useState(false);
  const full = own.items.length >= OWN_LIVE_MAX;

  function submit(e: FormEvent) {
    e.preventDefault();
    const noTitle = !title.trim();
    const noDescription = !description.trim();
    setMissing(noTitle);
    setUndescribed(noDescription);
    if (noTitle || noDescription) return;
    own.add(title, description);
    setTitle("");
    setDescription("");
  }

  return (
    <section className="card" aria-labelledby="career-own">
      <h2 className="card-label" id="career-own">
        {t.ownAchievements.title}
      </h2>
      <p className="card-note">{t.ownAchievements.note(OWN_XP, OWN_XP_ENTRIES)}</p>
      {own.items.length > 0 && (
        <ul className="own-list">
          {own.items.map((item, n) => (
            <li key={item.id}>
              <div className="own-text">
                <span className="own-title">{item.title}</span>
                {item.description && <span className="own-description">{item.description}</span>}
                <span className="own-xp">{n < OWN_XP_ENTRIES ? t.xp.total(OWN_XP) : t.ownAchievements.noXp}</span>
              </div>
              <button
                type="button"
                className={confirming === item.id ? "btn danger own-delete" : "btn own-delete"}
                aria-label={confirming === item.id ? t.ownAchievements.confirmLabel(item.title) : t.ownAchievements.deleteLabel(item.title)}
                onClick={() => {
                  if (confirming !== item.id) setConfirming(item.id);
                  else own.remove(item.id);
                }}
                onBlur={() => setConfirming(null)}
              >
                {confirming === item.id ? t.ownAchievements.confirm : t.ownAchievements.delete}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="own-form" onSubmit={submit} noValidate>
        <label className="field">
          <span>{t.ownAchievements.titleField}</span>
          <input
            type="text"
            value={title}
            required
            aria-invalid={missing}
            aria-describedby={missing ? "own-missing" : undefined}
            onChange={(e) => {
              setTitle(limit(title, e.target.value, OWN_TITLE_MAX));
              setMissing(false);
            }}
          />
          <small>{t.ownAchievements.count(Array.from(title).length, OWN_TITLE_MAX)}</small>
        </label>
        {missing && (
          <p className="card-note" id="own-missing" role="alert">
            {t.ownAchievements.titleRequired}
          </p>
        )}
        <label className="field">
          <span>{t.ownAchievements.descriptionField}</span>
          <textarea
            rows={3}
            value={description}
            required
            aria-invalid={undescribed}
            aria-describedby={undescribed ? "own-undescribed" : undefined}
            onChange={(e) => {
              setDescription(limit(description, e.target.value, OWN_DESCRIPTION_MAX));
              setUndescribed(false);
            }}
          />
          <small>{t.ownAchievements.count(Array.from(description).length, OWN_DESCRIPTION_MAX)}</small>
        </label>
        {undescribed && (
          <p className="card-note" id="own-undescribed" role="alert">
            {t.ownAchievements.descriptionRequired}
          </p>
        )}
        <button type="submit" className="btn primary own-add" disabled={full}>
          {t.ownAchievements.add}
        </button>
      </form>
    </section>
  );
}
