# Progress (autonomous loop)

## Done this cycle
- Cycle 1: added `--space-8` (32px) and used it for the three exact 32px paddings. 
- Cycle 2: tokenized 12 exact-scale px values inside `max()`/`calc()` (chooser.css:3, index.css 40/242/370/378/597, nav.css 12/188/239/391/413, tree.css:202). A script confirmed every replacement maps back to the original text. tsc, eslint clean, 1336 tests pass.
- Cycle 3: tokenized the last 5 exact px values in max() (index.css 349/422, nav.css 394, tree.css 170/224). Remaining raw spacing is off-scale only (10/14/18/20/96px, -4px at index.css:494).

- Cycle 4: listed the #164 raw-value exceptions in PR #233's body. No code change.

- Cycle 5: added `TestMode.test.tsx` (7 tests: hits pass/fail/already-passed, overlay and Close behaviour, undo/restart, count pass). `TestMode` was mocked everywhere and had no direct test. #204 item 3 (next tier line) and most of #166 were already in the code.

- Cycle 6: #217 and #232 landed as #235 without my review fixes, so ported them here: Menu history popped on tab-bar exit only (code hand-offs replace, so a following push keeps its place; answers Stefan's race concern), unused strings/CSS removed, Areas part chips switch the album page in place. 1405 tests pass.

## Next up
1. (done in cycle 4) #164 exceptions are listed in the PR body; 10px/20px tokens need Enzo's say.
2. Split `src/App.tsx` (over the 800 cap); #217/#232 have landed (#235), so it is unblocked.
3. #204 leftovers: 360px screenshots, real-device and Safari checks (need a device).

## Decisions
- Only exact matches use tokens, so the change is visually a no-op.
- Branch `auto/skill-tree` is based on main at 5ecca47; open PRs #217 and #232 are untouched.

## Blocked
- #214 vs #232 design choice and stage rules (`src/lib/stage.ts` is Stefan's) need Enzo and Stefan.
- #162, #163, #166 brand work and Play of the day content need Enzo and coach review.
- #195 Apple Watch needs a device.

## Notes for next cycle
- Worktree: ~/skill-tree-auto (node_modules is a symlink to ~/skill-tree/node_modules; do not commit it).
- Full vitest can show 2-4 timeout flakes under load; rerun failing files alone before assuming a regression.
