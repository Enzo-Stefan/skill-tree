PLAN COMPLETE: every unblocked item is done; the rest needs Enzo, Stefan or a device (see Blocked). Work below goes beyond the original plan.

# Progress (autonomous loop)

## Current task
#166 loading and empty-state polish.

## Done
- Free plan Play of the day picks only general questions; position questions are reserved for Pro.
- #236: level picker, position/foot choices and Play of the day wait for account data; failed card fetch retries on reconnect.
- Earlier (#233, merged): exact spacing values moved to tokens (#164), TestMode tests.

- Cycle 6: #217 and #232 landed as #235 without my review fixes, so ported them here: Menu history popped on tab-bar exit only (code hand-offs replace, so a following push keeps its place; answers Stefan's race concern), unused strings/CSS removed, Areas part chips switch the album page in place. 1405 tests pass.

- Cycle 7: moved the stage/tab-unlock state into `src/lib/useStage.ts` (App.tsx 1073 to 1026 lines, no behaviour change, 1413 tests pass). Still over the 800 cap.

- Cycle 8: finished the `src/App.tsx` split, 1073 to 794 lines (under the 800 cap). New modules: `useStage`, `useLedger`, `useTrainNav`, `usePageHistory`, `useTourStart`, `useSkillLinks`, `AppDialogs`, `TrainMore`. Removed the never-set `goingHome` branch. 1413 tests, tsc, eslint and the production build pass; not checked in a browser.

- Cycle 9: added direct tests for LevelPicker, BranchTabs, TreeSwitch, WeekDots, Dashboard, PracticeBar, PersonalBests, RoutineBlock, LevelUpBanner, NextUpCard, SignInDialog, AccountDialog, LevelTestDialog, LiftLogBlock, LeaderboardProfileDialog, TrainMore, useStage and useTourStart. Note: macOS is case-insensitive, so check for an existing `disclosure.test.tsx`-style file before creating `Foo.test.tsx`.

- Cycle 10: #166 "no flash" check by reading the code: the boot script sets `data-theme` and both `theme-color` metas before paint, and the splash, tokens and manifest all use the same `#0b0c0e` / `#f1f2f5`, so nothing to fix. Removed 26 lines of dead Strength panel CSS. Bundle: the 630 kB main chunk is react-dom (205 kB) plus tree and translation data; Supabase is already split out. No cheap code-splitting win without making tree data async.

- Cycle 11: fixed Stefan's #238 comment: `useStage` no longer saves or seeds a stage while the first cloud sync has failed (it only raises the in-memory stage), so a returning player on a new device keeps their tabs once a later sync succeeds. Two regression tests added.

- Cycle 12: fixed Enzo's #238 review items: Show all loads when the first cloud sync fails (regression test), Play of the day waits on `!progressLoading` instead of the position, share retry has its own `t.share.retry` string, `useCard` settles when Supabase is unavailable. 1551 tests, tsc and eslint pass.

## Next up
1. Finish #166 (loading and empty-state polish).
2. Check the App.tsx split in a real browser (history Back, tour, tabs); other files over 400 lines are worth a look too.
3. More general Play of the day questions (only 3 per level; needs coach review).
4. #164 10px/20px tokens and #204 device checks need Enzo.

## Decisions
- Position questions stay in the data model for Pro (Stefan: free plan is general only).

## Blocked
- Enzo's #238 decisions still open: Areas chips (open Train vs album page), free-plan Play of the day, `history.back()` on leaving Menu screens, whether `useStage`/`useLedger` live in lib or components (they import from components today), stage bugs carried from #235 (`useStage.ts` redirect sign-in, `hadActivity` at first render, `applySaved` jump).
- #217 / #232 / #235 design choice needs Enzo and Stefan.
- #236 needs a manual two-device check.

## Notes for next session
- #235 edits App.tsx too; expect conflicts with this branch.
- Run vitest in three shards; rerun a failing file alone before assuming a regression.
