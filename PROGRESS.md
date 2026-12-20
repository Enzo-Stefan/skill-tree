# Progress (autonomous loop)

## Current task
#166 loading and empty-state polish.

## Done
- Free plan Play of the day picks only general questions; position questions are reserved for Pro.
- #236: level picker, position/foot choices and Play of the day wait for account data; failed card fetch retries on reconnect.
- Earlier (#233, merged): exact spacing values moved to tokens (#164), TestMode tests.

- Cycle 6: #217 and #232 landed as #235 without my review fixes, so ported them here: Menu history popped on tab-bar exit only (code hand-offs replace, so a following push keeps its place; answers Stefan's race concern), unused strings/CSS removed, Areas part chips switch the album page in place. 1405 tests pass.

- Cycle 7: moved the stage/tab-unlock state into `src/lib/useStage.ts` (App.tsx 1073 to 1026 lines, no behaviour change, 1413 tests pass). Still over the 800 cap.

## Next up
1. Finish #166 (loading and empty-state polish).
2. Keep splitting `src/App.tsx` (1026 lines, cap 800). Next chunks, in order: the Train history block (nav state, openStep/openPart/showSkill/stepBack/pickArea, openPage/closePage and the popstate effect, about 200 lines, covered by `App.history.test.tsx`); then the end-of-file dialogs JSX (about 60 lines); then the xp/mastery memo block.
3. More general Play of the day questions (only 3 per level; needs coach review).
4. #164 10px/20px tokens and #204 device checks need Enzo.

## Decisions
- Position questions stay in the data model for Pro (Stefan: free plan is general only).

## Blocked
- #217 / #232 / #235 design choice needs Enzo and Stefan.
- #236 needs a manual two-device check.

## Notes for next session
- #235 edits App.tsx too; expect conflicts with this branch.
- Run vitest in three shards; rerun a failing file alone before assuming a regression.
