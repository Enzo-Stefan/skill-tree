export type SheetHeight = "half" | "full";

export const SHEET_DRAG_DISTANCE = 64;
export const SHEET_FLICK_SPEED = 0.5;
export const SHEET_DRAG_SLOP = 8;

export function settleSheet(from: SheetHeight, dy: number, velocity: number, sheetHeight: number): SheetHeight | "close" {
  const flickUp = velocity < -SHEET_FLICK_SPEED && dy < 0;
  const flickDown = velocity > SHEET_FLICK_SPEED && dy > 0;
  const up = dy < -SHEET_DRAG_DISTANCE || flickUp;
  const down = dy > SHEET_DRAG_DISTANCE || flickDown;
  if (from === "half") {
    if (up) return "full";
    if (down) return "close";
    return "half";
  }
  if (dy > sheetHeight * 0.6) return "close";
  if (down) return "half";
  return "full";
}

export const SHEET_FLICK_STALE_MS = 100;

export function releaseVelocity(velocity: number, msSinceLastMove: number): number {
  return msSinceLastMove > SHEET_FLICK_STALE_MS ? 0 : velocity;
}
