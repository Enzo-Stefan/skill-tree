export interface ToastAction {
  label: string;
  accessibleLabel?: string;
  run: () => void;
}

export interface Toast {
  text: string;
  action?: ToastAction;
}
