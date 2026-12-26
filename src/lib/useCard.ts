import { useCallback, useEffect, useRef, useState } from "react";
import { loadSupabase } from "../auth/client";
import { t } from "../i18n";
import type { SyncStatus } from "./useCloudSync";
import { fetchCard, NO_STAMPS, saveCard, type CardStamps, type PlayerCard, type StampedCard } from "./ratingHistory";
import { loadStored, reconcileCard, sameCard, sameStamped, storeCard, type Touched } from "./cardStore";

const UNTOUCHED: Touched = { position: false, foot: false };

export function useCard(userId: string | null, status: SyncStatus, onMessage?: (message: string) => void): { card: PlayerCard; setCard: (next: PlayerCard) => void; pending: boolean } {
  const [initial] = useState(loadStored);
  const [card, setCardState] = useState<PlayerCard>(initial.card);
  const latest = useRef(card);
  const owner = useRef<string | null>(initial.userId);
  const stamps = useRef<CardStamps>(initial.at);
  const touched = useRef<Touched>(UNTOUCHED);
  const accountReady = useRef<string | null>(null);
  const [settledFor, setSettledFor] = useState<string | null>(null);
  const saves = useRef<Promise<void>>(Promise.resolve());
  const mounted = useRef(false);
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

  useEffect(() => {
    latest.current = card;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    storeCard(card, owner.current, stamps.current);
  }, [card]);

  const enqueueSave = useCallback((id: string, value: PlayerCard, at: CardStamps) => {
    saves.current = saves.current
      .then(async () => {
        const client = await loadSupabase();
        if (client) await saveCard(client, id, value, at);
        failureShown.current = false;
      })
      .catch((e: unknown) => reportFailure("Player card save failed", e));
    return saves.current;
  }, [reportFailure]);

  useEffect(() => {
    if (!userId || status !== "ready") {
      accountReady.current = null;
      return;
    }
    let active = true;
    let inflight = false;
    touched.current = UNTOUCHED;
    const sync = (): void => {
      if (inflight) return;
      inflight = true;
      loadSupabase()
        .then(async (client) => {
          if (!active) return;
          if (!client) {
            setSettledFor(userId);
            return;
          }
          const fetched = await fetchCard(client, userId);
          if (!active) return;
          failureShown.current = false;
          const account: StampedCard = { ...fetched, at: fetched.at ?? NO_STAMPS };
          const merged = reconcileCard(account, { ...latest.current, at: stamps.current }, owner.current, userId, touched.current);
          owner.current = userId;
          accountReady.current = userId;
          setSettledFor(userId);
          const value: PlayerCard = { position: merged.position, foot: merged.foot };
          latest.current = value;
          stamps.current = merged.at;
          setCardState((current) => (sameCard(current, value) ? current : value));
          storeCard(value, userId, merged.at);
          if (!sameStamped(merged, account)) await enqueueSave(userId, value, merged.at);
        })
        .catch((e: unknown) => {
          if (active) setSettledFor(userId);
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
    };
    window.addEventListener("online", reconnected);
    return () => {
      active = false;
      window.removeEventListener("online", reconnected);
      retrySync.current = null;
    };
  }, [userId, status, enqueueSave, reportFailure]);

  const setCard = useCallback(
    (next: PlayerCard) => {
      const before = latest.current;
      touched.current = { position: touched.current.position || next.position !== before.position, foot: touched.current.foot || next.foot !== before.foot };
      const now = Date.now();
      stamps.current = { position: next.position !== before.position ? now : stamps.current.position, foot: next.foot !== before.foot ? now : stamps.current.foot };
      latest.current = next;
      setCardState(next);
      if (userId && status === "ready") {
        if (accountReady.current === userId) void enqueueSave(userId, next, stamps.current);
        else retrySync.current?.();
      }
    },
    [userId, status, enqueueSave],
  );

  const pending = userId !== null && status !== "error" && !(status === "ready" && settledFor === userId);

  return { card, setCard, pending };
}
