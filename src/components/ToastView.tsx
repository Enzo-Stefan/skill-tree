import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { TOAST_ACTION_MS, TOAST_EXIT_MS, TOAST_MS, TOAST_RESUME_MS, type Toast } from "./toast";
import { t } from "../i18n";
import "../toast.css";

export function ToastView({ toast, onGone }: { toast: Toast | null; onGone: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [leftId, setLeftId] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const remaining = useRef(0);
  const [left, setLeft] = useState(0);
  const onGoneRef = useRef(onGone);
  useEffect(() => {
    onGoneRef.current = onGone;
  });

  const id = toast?.id ?? null;
  const duration = toast?.action ? TOAST_ACTION_MS : TOAST_MS;
  const leaving = id !== null && leftId === id;
  const paused = hovered || focused || touched;

  useEffect(() => {
    remaining.current = duration;
    setLeft(duration);
    setHovered(false);
    setTouched(false);
    setFocused(card.current?.contains(document.activeElement) ?? false);
  }, [id, duration]);

  useEffect(() => {
    if (id === null || leaving || paused) return;
    const started = Date.now();
    const timer = window.setTimeout(() => setLeftId(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(remaining.current - (Date.now() - started), TOAST_RESUME_MS);
      setLeft(remaining.current);
    };
  }, [id, leaving, paused]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => onGoneRef.current(), TOAST_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  useEffect(() => {
    if (!touched) return;
    const release = () => setTouched(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [touched]);

  const hover = (e: PointerEvent) => {
    if (e.pointerType !== "touch") setHovered(true);
  };

  function onFocus(e: FocusEvent) {
    if (e.relatedTarget instanceof HTMLElement && !e.currentTarget.contains(e.relatedTarget)) cameFrom.current = e.relatedTarget;
    setFocused(true);
  }

  function close() {
    if (card.current?.contains(document.activeElement)) {
      const back = cameFrom.current?.isConnected ? cameFrom.current : document.querySelector<HTMLElement>('.tabbar [aria-current="page"]');
      back?.focus();
    }
    setLeftId(id);
  }

  const buttonState = { disabled: leaving, "aria-hidden": leaving || undefined };

  return (
    <div className="toast">
      <div
        ref={card}
        className={toast ? `toast-card${leaving ? " leaving" : ""}${paused ? " paused" : ""}` : "toast-idle"}
        onPointerEnter={hover}
        onPointerMove={hover}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") setTouched(true);
        }}
        onFocus={onFocus}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
      >
        <div className="toast-message" role="status">
          {toast && <span key={toast.id}>{toast.text}</span>}
        </div>
        {toast?.action && (
          <button
            className="toast-action"
            type="button"
            aria-label={toast.action.accessibleLabel}
            {...buttonState}
            onClick={() => {
              const action = toast.action!;
              onGone();
              action.run();
            }}
          >
            {toast.action.label}
          </button>
        )}
        {toast && (
          <>
            <button className="toast-close" type="button" aria-label={t.app.dismissToast} {...buttonState} onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            {!leaving && (
              <span
                key={`${toast.id}-${left}`}
                className="toast-timer"
                aria-hidden="true"
                style={{ animationDuration: `${duration}ms`, animationDelay: `${Math.min(left - duration, 0)}ms` }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
