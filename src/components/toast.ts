export interface ToastAction {
  label: string;
  /** What a screen reader says, when the visible label alone is unclear ("Undo" what?). */
  accessibleLabel?: string;
  run: () => void;
}

/** How long a message stays up, in ms. With an action it stays longer, so there is time to tap it. */
export const TOAST_MS = 2800;
export const TOAST_ACTION_MS = 6000;
/** After a pause there is always at least this long left, so Undo does not vanish under a returning finger. */
export const TOAST_RESUME_MS = 2000;
/** The exit animation. Keep in step with --dur-toast-exit in tokens.css. */
export const TOAST_EXIT_MS = 200;

export interface Toast {
  /** New for every message, so the same text shown again is timed and read out again. */
  id: number;
  text: string;
  action?: ToastAction;
}
