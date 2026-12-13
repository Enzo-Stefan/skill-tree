import { useRef, useState } from "react";
import { t } from "../i18n";
import { useModalFocus } from "./useModalFocus";

const STEPS = t.tutorial.steps;

function Art({ index }: { index: number }) {
  return (
    <div className={`tut-art tut-art-${index}`} aria-hidden="true">
      <span className="tut-chip a" />
      <span className="tut-chip b" />
      <span className="tut-chip c" />
    </div>
  );
}

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref, onDone);
  const last = index === STEPS.length - 1;
  const step = STEPS[index];
  return (
    <div className="tut" role="dialog" aria-modal="true" aria-label={t.tutorial.label} ref={ref}>
      <button type="button" className="tut-skip" onClick={onDone}>
        {last ? t.tutorial.close : t.tutorial.skip}
      </button>
      <div className="tut-stage" key={index} aria-live="polite">
        <Art index={index} />
        <h2 className="tut-title">{step.title}</h2>
        <p className="tut-body">{step.body}</p>
      </div>
      <div className="tut-foot">
        <ol className="tut-dots" aria-label={t.tutorial.progress(index + 1, STEPS.length)}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={i === index ? "on" : i < index ? "past" : ""} />
          ))}
        </ol>
        <div className="tut-actions">
          {index > 0 && (
            <button type="button" className="btn tut-back" onClick={() => setIndex(index - 1)}>
              {t.tutorial.back}
            </button>
          )}
          <button type="button" className="btn primary tut-next" onClick={last ? onDone : () => setIndex(index + 1)}>
            {last ? t.tutorial.start : t.tutorial.next}
          </button>
        </div>
      </div>
    </div>
  );
}
