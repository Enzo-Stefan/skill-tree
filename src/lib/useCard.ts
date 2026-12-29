import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadSupabase } from "../auth/client";
import { t } from "../i18n";
import type { SyncStatus } from "./useCloudSync";
import { fetchCard, NO_STAMPS, saveCard, UNTOUCHED, type CardStamps, type PlayerCard, type StampedCard, type Touched } from "./ratingHistory";
import { EMPTY_STORED, loadStored, mergeCard, reconcileCard, sameCard, sameStamped, storeCard } from "./cardStore";

/** Numbers the pick still to be saved in each field; 0 when there is none. */
const SAVED = { position: 0, foot: 0 };

interface CardState {
  card: PlayerCard;
  setCard: (next: PlayerCard) => void;
  /** The account's card has not arrived yet. */
  pending: boolean;
  /** It could not be loaded, so an empty field may not be empty in the account. */
  failed: boolean;
  /** Resolves once the saves on their way are done. A failed one is tried once more first. */
  flush: () => Promise<void>;
}

export function useCard(userId: string | null, status: SyncStatus, onMessage?: (message: string) => void, authLoading = false): CardState {
  const [initial] = useState(loadStored);
  const [card, setCardState] = useState<PlayerCard>(initial.card);
  const latest = useRef(card);
  const owner = useRef<string | null>(initial.userId);
  const stamps = useRef<CardStamps>(initial.at);
  const touched = useRef<Touched>(UNTOUCHED);
  const unsaved = useRef(SAVED);
  const picks = useRef(0);
  const accountReady = useRef<string | null>(null);
  const [settledFor, setSettledFor] = useState<string | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const saves = useRef<Promise<void>>(Promise.resolve());
  const saveFailed = useRef(false);
  const syncing = useRef<Promise<void>>(Promise.resolve());
  const retrySync = useRef<(() => void) | null>(null);
  const failureShown = useRef(false);
  const message = useRef(onMessage);
  message.current = onMessage;

  const reportFailure = useCallback((what: string, e: unknown) => {
    console.warn(what, e);
    if (failureShown.current) return;
    failureShown.current = true;
    message.current?.(t.playerCard.notSaved);
  }, []);

  const show = useCallback((value: PlayerCard, at: CardStamps) => {
    latest.current = value;
    stamps.current = at;
    setCardState((current) => (sameCard(current, value) ? current : value));
  }, []);

  // Another account's card is never shown or reused. Its stored copy stays until something else is saved here,
  // so an account that comes back finds it. While sign-in is still being checked nothing changes.
  useLayoutEffect(() => {
    if (!userId && authLoading) return;
    const stored = loadStored();
    const foreign = owner.current !== null && owner.current !== userId;
    const back = userId !== null && owner.current === null && stored.userId === userId;
    if (!foreign && !back) return;
    const mine = stored.userId === userId ? stored : EMPTY_STORED;
    owner.current = mine.userId;
    accountReady.current = null;
    saveFailed.current = false;
    touched.current = UNTOUCHED;
    unsaved.current = SAVED;
    show(mine.card, mine.at);
  }, [userId, authLoading, show]);

  const enqueueSave = useCallback((id: string, value: PlayerCard, at: CardStamps) => {
    const sent = unsaved.current;
    saves.current = saves.current
      .then(async () => {
        const client = await loadSupabase();
        const saved = client ? await saveCard(client, id, value, at, { position: sent.position !== 0, foot: sent.foot !== 0 }) : undefined;
        saveFailed.current = false;
        failureShown.current = false;
        // Another device may have changed the other field since this one loaded the card.
        if (!saved || accountReady.current !== id) return;
        const now = unsaved.current;
        unsaved.current = { position: now.position === sent.position ? 0 : now.position, foot: now.foot === sent.foot ? 0 : now.foot };
        const merged = mergeCard(saved, { ...latest.current, at: stamps.current });
        // A pick made while this save ran has its own save coming, so it stays on screen.
        if (unsaved.current.position) [merged.position, merged.at.position] = [latest.current.position, stamps.current.position];
        if (unsaved.current.foot) [merged.foot, merged.at.foot] = [latest.current.foot, stamps.current.foot];
        show({ position: merged.position, foot: merged.foot }, merged.at);
        storeCard(latest.current, id, merged.at);
      })
      .catch((e: unknown) => {
        saveFailed.current = true;
        reportFailure("Player card save failed", e);
      });
    return saves.current;
  }, [reportFailure, show]);

  const retrySave = useCallback(async () => {
    if (saveFailed.current && userId && accountReady.current === userId) await enqueueSave(userId, latest.current, stamps.current);
  }, [userId, enqueueSave]);

  // The first load comes first: a pick made while it runs is only saved once it is done.
  const flush = useCallback(() => syncing.current.then(() => saves.current).then(retrySave), [retrySave]);

  useEffect(() => {
    if (!userId || status !== "ready") {
      accountReady.current = null;
      return;
    }
    let active = true;
    let inflight = false;
    // Picks made while the progress was loading are still waiting, and count like ones made now.
    touched.current = { position: unsaved.current.position !== 0, foot: unsaved.current.foot !== 0 };
    const sync = (): void => {
      if (inflight) return;
      inflight = true;
      syncing.current = loadSupabase()
        .then(async (client) => {
          if (!active) return;
          if (!client) {
            setSettledFor(userId);
            return;
          }
          const fetched = await fetchCard(client, userId);
          if (!active) return;
          failureShown.current = false;
          setFailedFor(null);
          const account: StampedCard = { ...fetched, at: fetched.at ?? NO_STAMPS };
          const merged = reconcileCard(account, { ...latest.current, at: stamps.current }, owner.current, userId, touched.current);
          // A pick that lost to the account's card is no longer waiting to be saved.
          if (merged.position !== latest.current.position) unsaved.current = { ...unsaved.current, position: 0 };
          if (merged.foot !== latest.current.foot) unsaved.current = { ...unsaved.current, foot: 0 };
          owner.current = userId;
          accountReady.current = userId;
          setSettledFor(userId);
          const value: PlayerCard = { position: merged.position, foot: merged.foot };
          show(value, merged.at);
          storeCard(value, userId, merged.at);
          if (!sameStamped(merged, account)) await enqueueSave(userId, value, merged.at);
          else unsaved.current = SAVED;
        })
        .catch((e: unknown) => {
          if (active) {
            setSettledFor(userId);
            setFailedFor(userId);
          }
          reportFailure("Player card sync failed", e);
        })
        .finally(() => {
          inflight = false;
        });
    };
    retrySync.current = sync;
    sync();
    const reconnected = () => {
      if (accountReady.current !== userId) sync();
      else void flush();
    };
    window.addEventListener("online", reconnected);
    return () => {
      active = false;
      window.removeEventListener("online", reconnected);
      retrySync.current = null;
    };
  }, [userId, status, enqueueSave, reportFailure, show, flush]);

  const setCard = useCallback(
    (next: PlayerCard) => {
      const before = latest.current;
      touched.current = { position: touched.current.position || next.position !== before.position, foot: touched.current.foot || next.foot !== before.foot };
      const now = Date.now();
      // Always later than the stamp it replaces, which may come from a device whose clock runs ahead.
      const after = (at: number | null) => Math.max(now, (at ?? 0) + 1);
      stamps.current = { position: next.position !== before.position ? after(stamps.current.position) : stamps.current.position, foot: next.foot !== before.foot ? after(stamps.current.foot) : stamps.current.foot };
      if (userId) {
        const pick = ++picks.current;
        unsaved.current = { position: next.position !== before.position ? pick : unsaved.current.position, foot: next.foot !== before.foot ? pick : unsaved.current.foot };
      }
      latest.current = next;
      setCardState(next);
      owner.current = userId ?? owner.current;
      storeCard(next, owner.current, stamps.current);
      if (userId && status === "ready") {
        if (accountReady.current === userId) void enqueueSave(userId, next, stamps.current);
        else retrySync.current?.();
      }
    },
    [userId, status, enqueueSave],
  );

  const pending = userId !== null && status !== "error" && !(status === "ready" && settledFor === userId);

  const failed = userId !== null && (status === "error" || (status === "ready" && failedFor === userId));

  return { card, setCard, pending, failed, flush };
}
