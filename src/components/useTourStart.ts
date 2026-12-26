import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { loadSupabase } from "../auth/client";
import { hasCloudProgress } from "../lib/cloud";
import { saveTutorialSeen } from "../lib/tutorial";

interface Options {
  userId: string | null;
  authLoading: boolean;
  cloudStatus: string;
  hasPlayed: boolean;
  tourDue: boolean;
  setTourDue: Dispatch<SetStateAction<boolean>>;
  tourStep: number | null;
  setTourStep: Dispatch<SetStateAction<number | null>>;
  onFirstScreen: boolean;
}

export function useTourStart({ userId, authLoading, cloudStatus, hasPlayed, tourDue, setTourDue, tourStep, setTourStep, onFirstScreen }: Options) {
  useEffect(() => {
    if (hasPlayed) setTourDue(false);
  }, [hasPlayed, setTourDue]);
  const [unusedAccountId, setUnusedAccountId] = useState<string | null>(null);
  useEffect(() => {
    if (!tourDue || !userId || cloudStatus !== "ready") return;
    let active = true;
    loadSupabase()
      .then(async (client) => {
        if (!client) return;
        const used = await hasCloudProgress(client, userId);
        if (!active) return;
        if (used) setTourDue(false);
        else setUnusedAccountId(userId);
      })
      .catch((e: unknown) => console.warn(e));
    return () => {
      active = false;
    };
  }, [tourDue, userId, cloudStatus, setTourDue]);

  const tourReady = tourDue && !authLoading && onFirstScreen && (!userId || (cloudStatus === "ready" && unusedAccountId === userId)) && !hasPlayed && tourStep === null;
  useEffect(() => {
    if (!tourReady) return;
    setTourDue(false);
    saveTutorialSeen();
    setTourStep(0);
  }, [tourReady, setTourDue, setTourStep]);
}
