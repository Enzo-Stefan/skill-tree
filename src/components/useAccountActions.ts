import type { Auth } from "../auth/useAuth";
import { flushSaves } from "../lib/flushSaves";
import { dropKept } from "../lib/kept";
import { chooseLanguage, t, type Language } from "../i18n";

interface Options {
  auth: Auth;
  cloud: { flush: () => Promise<void>; discard: () => void };
  flushCard: () => Promise<void>;
  showToast: (text: string) => void;
}

/** What leaves the page or the account. Each one first gives the saves on their way a chance to finish. */
export function useAccountActions({ auth, cloud, flushCard, showToast }: Options) {
  const flushAll = () => flushSaves([cloud.flush(), flushCard()]);
  const accountAuth: Auth = {
    ...auth,
    signOut: async () => {
      await flushAll();
      await auth.signOut();
    },
    deleteAccount: async () => {
      cloud.discard();
      const id = auth.account?.id;
      const error = await auth.deleteAccount();
      if (!error && id) dropKept(id);
      return error;
    },
  };
  async function switchLanguage(code: Language | null) {
    await flushAll();
    if (chooseLanguage(code) === "notSaved") showToast(t.app.languageNotSaved);
  }
  return { accountAuth, flushAll, switchLanguage };
}
