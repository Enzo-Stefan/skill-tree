import { useEffect, useRef, useState, type FormEvent } from "react";
import { THEORY_QUESTIONS, type TheoryTier } from "../data/theory";
import { THEORY_CAP } from "../data/xp";
import { language, t } from "../i18n";
import { activePlay, clearShown, loadAnswer, loadShown, optionOrder, pickPlay, playWords, playXp, saveAnswer, saveShown, type PlayAnswer } from "../lib/theory";
import type { XpEvent } from "../lib/xp";
import { Disclosure } from "./Disclosure";

interface Props {
  treeId: string;
  day: string;
  level: string | null;
  position: string | null;
  events: XpEvent[];
  onAnswer: (day: string, tier: TheoryTier) => void;
}

export function PlayOfTheDay({ treeId, day, level, position, events, onAnswer }: Props) {
  const [saved, setSaved] = useState(() => loadAnswer(treeId));
  const [choice, setChoice] = useState<string | null>(null);
  const [justAnswered, setJustAnswered] = useState(false);
  const [choiceFor, setChoiceFor] = useState("");
  const resultRef = useRef<HTMLHeadingElement>(null);

  const ledger = activePlay(events, day);
  const answer = ledger && saved?.day === day ? saved : null;
  const [shown, setShown] = useState(() => loadShown(treeId));
  const fixed = level !== null && shown?.day === day ? THEORY_QUESTIONS.find((q) => q.id === shown.qid) : undefined;
  const question = (answer && THEORY_QUESTIONS.find((q) => q.id === answer.qid)) || fixed || pickPlay(day, level, position);
  const questionId = question?.id;
  useEffect(() => {
    // No level yet (first visit, or after a reset): do not lock a question the player did not choose.
    if (level === null) {
      if (shown) {
        clearShown(treeId);
        setShown(null);
      }
      return;
    }
    if (!questionId || shown?.day === day) return;
    const next = { day, qid: questionId };
    saveShown(treeId, next);
    setShown(next);
  }, [day, level, questionId, shown, treeId]);

  const asked = `${day}:${question?.id}`;
  if (choiceFor !== asked) {
    setChoiceFor(asked);
    setChoice(null);
  }

  useEffect(() => {
    if (justAnswered) resultRef.current?.focus();
  }, [justAnswered]);

  if (!question) return null;

  const words = playWords(question, language);
  const chosen = answer ? words.options.find((o) => o.id === answer.optionId) : undefined;
  const picked = chosen && ledger?.xp === playXp(chosen.tier) ? chosen : undefined;
  const earned = ledger?.xp ?? (picked ? playXp(picked.tier) : 0);
  const done = !!ledger || !!picked;

  function lockIn(e: FormEvent) {
    e.preventDefault();
    const option = words.options.find((o) => o.id === choice);
    if (!option || done) return;
    const next: PlayAnswer = { day, qid: question!.id, optionId: option.id };
    saveAnswer(treeId, next);
    setSaved(next);
    setJustAnswered(true);
    onAnswer(day, option.tier);
  }

  const choiceValid = choice !== null && words.options.some((o) => o.id === choice);
  const order = optionOrder(question, day);
  const sorted = order.map((id) => words.options.find((o) => o.id === id)!);

  return (
    <Disclosure title={t.theory.title} figure={done ? t.theory.figureDone : t.theory.figureOpen(THEORY_CAP)}>
      <div className="card dash-card theory">
        <h2 className="card-label">{t.theory.title}</h2>
        {picked ? (
          <>
            <h3 className={`theory-result ${picked.tier}`} tabIndex={-1} ref={resultRef}>
              {t.theory.tiers[picked.tier]} · {t.theory.earned(earned)}
            </h3>
            <p className="theory-scenario">{words.scenario}</p>
            <ul className="theory-options">
              {sorted.map((o) => (
                <li key={o.id} className={`theory-option ${o.tier}${o.id === picked.id ? " mine" : ""}`}>
                  <span className="theory-tier">
                    {t.theory.tiers[o.tier]}
                    {o.id === picked.id && ` · ${t.theory.yourAnswer}`}
                  </span>
                  <span className="theory-text">{o.text}</span>
                  <span className="card-note">{o.why}</span>
                </li>
              ))}
            </ul>
            <p className="card-note">
              <strong>{t.theory.takeaway}:</strong> {words.concept}
            </p>
            {position === null && <p className="card-note">{t.theory.positionNudge}</p>}
            <p className="card-note">{t.theory.comeBack}</p>
          </>
        ) : done ? (
          <>
            <p className="card-note">{t.theory.doneElsewhere(earned)}</p>
            <p className="card-note">{t.theory.comeBack}</p>
          </>
        ) : (
          <form onSubmit={lockIn}>
            <fieldset className="theory-choices">
              <legend className="theory-scenario">
                {words.scenario}
                <span className="card-label">{t.theory.choose}</span>
              </legend>
              {sorted.map((o) => (
                <label key={o.id} className={`theory-choice${choice === o.id ? " on" : ""}`}>
                  <input type="radio" name={`theory-${day}`} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
                  <span>{o.text}</span>
                </label>
              ))}
            </fieldset>
            <button type="submit" className="btn primary theory-submit" disabled={!choiceValid}>
              {t.theory.lockIn}
            </button>
            <p className="card-note">{t.theory.lockNote}</p>
          </form>
        )}
      </div>
    </Disclosure>
  );
}
