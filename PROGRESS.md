# Progress (autonomous loop)

## Current task
#166 loading and empty-state polish.

## Done
- Free plan Play of the day picks only general questions; position questions are reserved for Pro.
- #236: level picker, position/foot choices and Play of the day wait for account data; failed card fetch retries on reconnect.
- Earlier (#233, merged): exact spacing values moved to tokens (#164), TestMode tests.

## Next up
1. Finish #166.
2. Split `src/App.tsx` once #217/#232/#235 are decided.
3. More general Play of the day questions (only 3 per level; needs coach review).

## Decisions
- Position questions stay in the data model for Pro (Stefan: free plan is general only).

## Blocked
- #217 / #232 / #235 design choice needs Enzo and Stefan.
- #236 needs a manual two-device check.

## Notes for next session
- #235 edits App.tsx too; expect conflicts with this branch.
- Run vitest in three shards; rerun a failing file alone before assuming a regression.
