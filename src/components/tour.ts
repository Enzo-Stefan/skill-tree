/** The tutorial's steps: what each one points at, and which screen it needs. */
export const TOUR_STEPS = [
  { id: "area", screen: "areas", target: ".chooser-list" },
  { id: "part", screen: "parts", target: ".chooser-list" },
  { id: "skill", screen: "skill", target: ".panel .drill" },
  { id: "test", screen: "skill", target: ".panel .test" },
  { id: "tabs", screen: "areas", target: '.tabbar [data-tab="progress"], .tabbar [data-tab="settings"]' },
] as const;
