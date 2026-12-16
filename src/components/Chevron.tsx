import { line } from "./chooserIcons";

export function Chevron({ back }: { back?: boolean }) {
  return (
    <svg {...line} className="chooser-chevron" strokeWidth={2}>
      <path d={back ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}
