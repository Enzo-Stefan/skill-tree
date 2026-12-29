/** Waits for saves on their way, but never longer than `ms`, so signing out or reloading cannot hang. */
export async function flushSaves(saves: Promise<unknown>[], ms = 3000): Promise<void> {
  await Promise.race([Promise.allSettled(saves), new Promise((resolve) => window.setTimeout(resolve, ms))]);
}
