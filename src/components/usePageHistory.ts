import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { Tree } from "../types";
import { skillFromSearch, skillUrl, withoutSkillParam } from "../lib/skillLink";
import { isMenuScreen, MENU_SCREENS, type Tab } from "./tabs";
import { readTrainNav, type TrainNav } from "./trainNav";

interface Options {
  tree: Tree;
  trees: Tree[];
  link: { skillId: string } | null;
  tabRef: MutableRefObject<Tab>;
  setTab: Dispatch<SetStateAction<Tab>>;
  setPageId: Dispatch<SetStateAction<string | null>>;
  setSelectedId: Dispatch<SetStateAction<string>>;
  setSheetOpen: Dispatch<SetStateAction<boolean>>;
  navRef: MutableRefObject<TrainNav | null>;
  setNav: Dispatch<SetStateAction<TrainNav | null>>;
  setSwitching: Dispatch<SetStateAction<string | null>>;
  switchToTree: (id: string) => Promise<void>;
  pickerOpenRef: MutableRefObject<boolean>;
  answeredLevelRef: MutableRefObject<() => void>;
  sheetInHistory: MutableRefObject<boolean>;
}

export function usePageHistory({ tree, trees, link, tabRef, setTab, setPageId, setSelectedId, setSheetOpen, navRef, setNav, setSwitching, switchToTree, pickerOpenRef, answeredLevelRef, sheetInHistory }: Options) {
  const pageInHistory = useRef(false);
  const closingToTree = useRef(false);
  function openPage(id: string) {
    setSelectedId(id);
    setSheetOpen(false);
    const depth = (pageInHistory.current ? (window.history.state?.pageDepth ?? 0) : 0) + 1;
    const { skillSheet, ...state } = window.history.state ?? {};
    const url = skillUrl(window.location.href, id, tree.id);
    if (skillSheet && sheetInHistory.current) {
      sheetInHistory.current = false;
      window.history.replaceState({ ...state, skillPage: true, pageDepth: depth }, "", url);
    } else {
      window.history.pushState({ ...window.history.state, skillPage: true, pageDepth: depth }, "", url);
    }
    pageInHistory.current = true;
    setPageId(id);
    window.scrollTo(0, 0);
  }

  function closePage() {
    // Only step back over entries this session pushed (after a reload history.state can still say skillPage while
    // the previous entry is another site). Following prerequisites stacks entries, so go back over all of them.
    const depth = pageInHistory.current ? (window.history.state?.pageDepth ?? 0) : 0;
    if (depth > 0) {
      pageInHistory.current = false;
      closingToTree.current = link !== null;
      window.history.go(-depth);
      return;
    }
    window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
    setPageId(null);
  }

  const switchRef = useRef(switchToTree);
  useEffect(() => {
    switchRef.current = switchToTree;
  });
  const poppingMenuScreen = useRef(false);
  useEffect(() => {
    const onPop = () => {
      if (poppingMenuScreen.current) {
        poppingMenuScreen.current = false;
        return;
      }
      const menuScreen = window.history.state?.menuScreen;
      // Also when the entry names another screen: leaving by the tab bar and going Forward leaves one of those.
      if (isMenuScreen(tabRef.current) && menuScreen !== tabRef.current) {
        setTab("menu");
        return;
      }
      if (tabRef.current === "menu" && MENU_SCREENS.includes(menuScreen)) {
        setTab(menuScreen);
        return;
      }
      if (menuScreen && !isMenuScreen(tabRef.current)) window.history.replaceState({ ...window.history.state, menuScreen: null }, "");
      const step = readTrainNav(window.history.state);
      // Back onto a step of another area (after switching area from inside a part): go back to that area.
      if (step && step.tree !== tree.id && trees.some((x) => x.id === step.tree)) {
        setSwitching(step.tree);
        void switchRef.current(step.tree);
        return;
      }
      if (step?.tree !== navRef.current?.tree || step?.branch !== navRef.current?.branch) {
        navRef.current = step;
        setNav(step);
        setSwitching(null);
        setSheetOpen(false);
        if (pickerOpenRef.current) answeredLevelRef.current();
      }
      if (closingToTree.current) {
        closingToTree.current = false;
        window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
        setPageId(null);
        return;
      }
      const open = skillFromSearch([tree], window.location.search);
      setPageId(open?.skillId ?? null);
      if (open) setSelectedId(open.skillId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [tree, trees, tabRef, setTab, setPageId, setSelectedId, setSheetOpen, navRef, setNav, setSwitching, pickerOpenRef, answeredLevelRef]);

  return { openPage, closePage, poppingMenuScreen };
}
