const PATHS: Record<string, string> = {
  football: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5 3.8 2.8-1.5 4.5H9.7l-1.5-4.5L12 8Zm0 0V3m3.8 7.8 4.8-1.6m-6.3 6.1 3 4.1m-7.6-4.1-3 4.1m1.5-8.6L3.4 9.2",
  weights: "M3 10v4m3-7v10m12-10v10m3-7v4M6 12h12",
  bc: "M12 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM5 17c2 2.5 4.3 3.5 7 3.5s5-1 7-3.5",
  ps: "M4 12h11m-4-5 5 5-5 5m9-12v14",
  dr: "M5 20c9 0 1-8 9-8s0-8 5-8M4 9h2m12 7h2",
  sh: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 4h.01",
  df: "M12 3 5 6v5c0 4.6 2.9 8.3 7 10 4.1-1.7 7-5.4 7-10V6l-7-3Z",
  ft: "M3 12h4l3-7 4 14 3-7h4",
  lg: "M9 3v8l-2 9m8-17v8l2 9M7 20H4m13 0h3",
  pw: "M13 2 5 14h6l-1 8 9-12h-6l1-8Z",
  cr: "M8 4h8l2 4-2 12H8L6 8l2-4Zm4 3v10m-3-7h6m-6 4h6",
  ip: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v8m-4-4h8",
};

const line = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function ChooserIcon({ id }: { id: string }) {
  if (import.meta.env.DEV && !PATHS[id]) console.warn(`ChooserIcon: no icon path for "${id}", using the fallback`);
  return (
    <svg {...line} strokeWidth={1.75}>
      <path d={PATHS[id] ?? PATHS.sh} />
    </svg>
  );
}

export function Chevron({ back }: { back?: boolean }) {
  return (
    <svg {...line} className="chooser-chevron" strokeWidth={2}>
      <path d={back ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}
