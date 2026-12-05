import { useId, type ReactNode } from "react";

interface Props {
  title: string;
  figure?: string;
  group?: boolean;
  children: ReactNode;
}

export function Disclosure({ title, figure, group, children }: Props) {
  const bodyId = useId();
  return (
    <details className={group ? "more" : "more solo"}>
      <summary className="card more-summary" aria-controls={bodyId}>
        <span className="more-title">{title}</span>
        {figure && <span className="card-aside">{figure}</span>}
      </summary>
      <div className="more-body" id={bodyId}>{children}</div>
    </details>
  );
}
