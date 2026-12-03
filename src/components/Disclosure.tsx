import { useId, type ReactNode } from "react";

interface Props {
  title: string;
  /** The one figure worth seeing while the section is closed. */
  figure?: string;
  /** Several cards inside, so each keeps its visible heading. With one card, the summary stands in for it. */
  group?: boolean;
  children: ReactNode;
}

/** Secondary detail behind a tap. Native details/summary, so keyboard and expanded state come with it. Starts closed. */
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
