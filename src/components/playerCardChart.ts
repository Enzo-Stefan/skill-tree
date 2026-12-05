import { MAX_RATING } from "../lib/ratings";
import type { RatingSnapshot } from "../lib/ratingHistory";

export const CHART_W = 280;
export const CHART_H = 80;
const CHART_PAD_Y = 6;
const MIN_SPAN = 8;

export interface ChartRange {
  low: number;
  high: number;
}

export function chartRange(history: RatingSnapshot[]): ChartRange {
  const values = history.map((s) => s.overall);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(2, Math.ceil((max - min) * 0.2));
  const span = Math.min(MAX_RATING, Math.max(MIN_SPAN, max - min + 2 * pad));
  const low = Math.min(Math.max(0, (min + max) / 2 - span / 2), MAX_RATING - span);
  return { low, high: low + span };
}

export function historyPoints(history: RatingSnapshot[]): string {
  if (history.length < 2) return "";
  const { low, high } = chartRange(history);
  const step = CHART_W / (history.length - 1);
  const drawable = CHART_H - 2 * CHART_PAD_Y;
  return history
    .map((s, i) => {
      const x = Math.round(i * step * 10) / 10;
      const y = Math.round((CHART_PAD_Y + drawable * (1 - (s.overall - low) / (high - low))) * 10) / 10;
      return `${x},${y}`;
    })
    .join(" ");
}
