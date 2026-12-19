import { line, PATHS } from "./chooserIcons";

export function ChooserIcon({ id }: { id: string }) {
  return (
    <svg {...line} strokeWidth={1.75}>
      <path d={PATHS[id] ?? PATHS.sh} />
    </svg>
  );
}
