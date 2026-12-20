# Road to launch: from main 5ecca47 (2026-12-20) to done

"Complete" here means: a simple first-run app, finished brand, content a coach has checked, tested on real phones, and ready to market on Instagram and TikTok. Stefan reviews every PR.

## Where we are

Merged: all five rebrand slices (#196 to #201), simple chooser (#213), polish (#216), first-visit tutorial (#215), Play of the day first slice (#202), mastery tier line (#205), Career achievements (#225), one section at a time (#229), phone fixes (#230), spacing tokens (#231).

Open PRs:
- #217 section view, 3 tabs with a Menu, Continue button. Reviewed, not yet approved.
- #232 draft: progressive unlock on that 3-tab bar. Stacked on #217 and conflicts with its head. Replaces closed #214.
- #235 #217 and #232 combined on one branch, targeting main. Merge it or the two PRs, not both.
- #233 spacing-token work: approved and merged.

Open issues: #208 simplify, #209 tutorial, #204 next improvements, #195 Apple Watch, #181 rebrand umbrella, #183/#184 Play of the day, #167 with #162 to #166 UI polish.

## P0: finish the simple app (#208), this week

1. Review and approve #235 (#217 plus #232), then close #217 and #232. Check first at 360, 390, 768 px. If progressive unlock is dropped, merge #217 alone and close #232 and #235.
2. Answer the four open questions on #232 (Menu dot for "Add to plan", dot on the desktop icon rail, Career unlock stage, "Settings under Menu" tour wording).
3. Enzo decides whether 10px and 20px get spacing tokens (#233 left them out).
4. Close #208 and #209 after #217 and #232 land (tutorial already shipped in #215; verify its steps match the 3-tab bar and the Menu step).

## P0: rebrand decisions only Enzo can make (#181)

5. App name (needs sign-off from Enzo and Stefan): keep "hapi skill" or change. Needs a trademark and handle search. Blocks the OG image, store text and share captions.
6. Silhouette art (needs sign-off from Enzo and Stefan): who draws the 32 cards, which style. Needs an approved sample before any bulk work. Cards use a placeholder slot until then.
7. Interactive accent: PR #212 chose light blue over silver. Confirm that is final, since the brand brief said no blue. Update the brand note either way.

## P1: polish and quality (#167, #204)

8. #162 palette, #163 glass depth, #166 motion and loading states. Check what #212, #216 and #226 already covered, then close or shrink each. One PR each, tokens only.
9. Split `src/App.tsx` (1057 lines, cap is 800) after #217 and #232 land.
10. Real-device check (#204 item 4): iPhone Safari, 360 and 768 px, album map view, reduced motion. Needs a physical phone and about an hour.
11. Regenerate the stale docs screenshots (rebrand step 5 leftover).

## P1: content (Stefan's side, needs a coach or teammates)

12. Play of the day: coach review of the 12 draft questions, more per level (3 today, so each repeats every 3 days), position-specific plays.
13. Content audit in `plan/content-audit-126.md`: rewrite the 17 weak how-to lines, share repeated exercise text in weights. The "Take the test" gating already ships in `src/lib/testGate.ts`.
14. Spanish check for anything added since #57.

## P2: after launch

15. #195 Apple Watch and workout linking. A web app cannot read HealthKit, so this needs a native shell. See `plan/react-native-vs-pwa.md` (estimate 10 to 14 weeks). Decide only after launch data.
16. More trees beyond football and strength.
17. Push reminders for habit retention (works on Android PWA, only installed PWAs on iOS).

## Launch checklist

- [ ] #217, #232 (or closure), #233 merged and main green
- [ ] App name decided, OG image and manifest updated
- [ ] Privacy page and account deletion still correct after the changes
- [ ] Tested on a real iPhone and a real Android phone, offline included
- [ ] One 15 second vertical clip (stick a card into the album) recorded for TikTok and Instagram
- [ ] Coach has checked drill targets and theory questions

## Risks

- Stefan is the required reviewer. PRs waiting on him are the main bottleneck.
- #232 stacks on #217, so a late #217 review delays the whole simplify track (#235 merges them).
- The name and silhouette decisions are open since 2026-12-03 and block the share assets.
