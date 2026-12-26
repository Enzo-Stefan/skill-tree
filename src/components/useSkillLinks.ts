import type { Tree } from "../types";
import type { Results } from "./useResults";
import { browserShare } from "../lib/browserShare";
import { challengeResult, challengeText, shareChallenge } from "../lib/challenge";
import { bestResult, resultDirection } from "../lib/results";
import { skillUrl } from "../lib/skillLink";
import { t } from "../i18n";

interface Options {
  tree: Tree;
  results: Results;
  showToast: (text: string) => void;
}

export function useSkillLinks({ tree, results, showToast }: Options) {
  function copySkillLink(id: string) {
    const url = skillUrl(window.location.href, id, tree.id);
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(url))
      .then(() => showToast(t.app.linkCopied))
      .catch(() => window.prompt(t.panel.copyLink, url));
  }

  function challengeMate(skillId: string) {
    const skill = tree.skills.find((s) => s.id === skillId);
    const better = skill ? resultDirection(tree, skill) : null;
    const value = bestResult(tree, results.results, skillId)?.value;
    if (!skill || !better || value === undefined) return;
    const url = skillUrl(window.location.href, skillId, tree.id);
    const text = challengeText(skill.name, challengeResult(value), better, url);
    void shareChallenge(t.challenge.title(skill.name), text, t.challenge.copyPrompt, () => showToast(t.challenge.copied), browserShare());
  }

  return { copySkillLink, challengeMate };
}
