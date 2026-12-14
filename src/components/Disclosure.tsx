import { useId, type ReactNode } from "react";

interface Props {
  title: string;
  figure?: string;
  group?: boolean;
  open?: boolean;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
}

export function Disclosure({ title, figure, group, open, onToggle, children }: Props) {
  const bodyId = useId();
  return (
    <details className={group ? "more" : "more solo"} open={open} onToggle={onToggle && ((e) => onToggle(e.currentTarget.open))}>
      <summary className="card more-summary" aria-controls={bodyId}>
        <span className="more-title">{title}</span>
        {figure && <span className="card-aside">{figure}</span>}
      </summary>
      <div className="more-body" id={bodyId}>{children}</div>
    </details>
  );
}
