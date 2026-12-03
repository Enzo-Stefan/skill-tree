export interface ToastAction {
  label: string;
  /** What a screen reader says, when the visible label alone is unclear ("Undo" what?). */
  accessibleLabel?: string;
  run: () => void;
}

export const TOAST_MS = 2800;
export const TOAST_ACTION_MS = 6000;
export const TOAST_RESUME_MS = 2000;
/** Keep in step with --dur-toast-exit in tokens.css. */
export const TOAST_EXIT_MS = 200;

export interface Toast {
  id: number;
  text: string;
  action?: ToastAction;
}
