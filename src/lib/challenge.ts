import { t } from "../i18n";
import type { Better } from "./results";

export interface ChallengeStrings {
  lower: (skill: string, time: string) => string;
  higher: (skill: string, time: string) => string;
}

export function challengeText(
  skillName: string,
  time: string,
  better: Better,
  url: string,
  strings: ChallengeStrings = t.challenge,
): string {
  return `${strings[better](skillName, time)}\n${url}`;
}

export interface ShareEnv {
  share?: (data: { title: string; text: string }) => Promise<void>;
  writeText?: (text: string) => Promise<void>;
  prompt: (message: string, value: string) => unknown;
}

/**
 * Shares the challenge: the share sheet where there is one, else the clipboard, else a prompt to copy by hand.
 * Cancelling the share sheet does nothing; any other share failure falls back to the clipboard.
 * The prompt can be suppressed in some PWA or embedded contexts, like the copy-link one.
 *
 * Args:
 *   title: The share sheet title.
 *   text: The message to share.
 *   promptTitle: The wording above the text in the prompt fallback.
 *   onCopied: Called after the text reached the clipboard.
 *   env: The browser functions to use.
 */
export async function shareChallenge(
  title: string,
  text: string,
  promptTitle: string,
  onCopied: () => void,
  env: ShareEnv,
): Promise<void> {
  const copy = async () => {
    try {
      if (!env.writeText) throw new Error("no clipboard");
      await env.writeText(text);
      onCopied();
    } catch {
      env.prompt(promptTitle, text);
    }
  };
  if (!env.share) return copy();
  try {
    await env.share({ title, text });
  } catch (e: unknown) {
    // Checked by name: some browsers and webviews reject with a plain Error rather than a DOMException.
    if ((e as { name?: unknown } | null)?.name === "AbortError") return;
    await copy();
  }
}

export function savesSeconds(checkKind: string): boolean {
  return checkKind === "time";
}

export function challengeResult(value: number): string {
  return t.testMode.seconds(value);
}

export function showChallengeButton(saved: boolean, canChallenge: boolean, phase: string, checkKind: string): boolean {
  return saved && canChallenge && phase === "passed" && savesSeconds(checkKind);
}
