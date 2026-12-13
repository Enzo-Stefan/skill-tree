# #208: keep / hide / remove list, per screen

Status: PROPOSED. Needs Stefan + Enzo agreement before any change (the issue requires both).
Checked against: branch feat/simplify-208-slice2 at aa3e598 (after PR #217). No src/ files were edited.
Screenshots: /private/tmp/claude-501/s/529264640559/scratchpad/shots2/ (390 and 1280 widths, fresh and seeded).

Verdict words: keep, hide until needed (shown only when a condition is met), remove.
"Today" describes the current code. The copy strings come from src/i18n/en.ts.

## Highest-impact proposals

1. Skills tab (the "Train" header plus Dashboard, shown above every branch view): remove five blocks that repeat other screens. These are NextUpCard, PracticeBar, a second RankProgress, the Form card, and the Overall progress card. The next skill is named four times today (Continue button, NEXT UP tag, NextUpCard, section Start button). Keep one.
2. Progress tab: remove the Rank disclosure, because the rank bar already sits in the Skills-tab header. Hide the Player card and the Career menu item until the player has passed one skill or trained once.
3. Hide first-run copy once it has done its job: the header tagline, the Train-home hint, the "Pass this skill by taking its test" hint in the skill sheet, and the empty "Recent" card text. Hide the "Level: Pick" header button until one skill is passed.
4. Settings: collapse Appearance (3 rows) and Language (N rows) into one row each, each showing the current value. Remove the static "Videos" row, which has no action. Move "Version" to the bottom.
5. Concepts: one word per concept (see section a). The biggest fixes are "Form" (becomes "XP"), "Missions" (becomes "Today"), "Level" (used for four different things), and "part / area / section" (becomes "branch").

---

## 1. Train home (AreasScreen, bottom tab "Train")

Source: src/components/AreasScreen.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Heading "What do you want to train?" | Page title (h1) | keep | Always | Works as the page question. |
| Continue button "Continue: <skill>" | Primary black button with next skill name | keep | After the first pass (done.size > 0) | Only primary action on this screen. |
| Hint "Pick an area, then the part you want to work on." | Grey paragraph under the heading | remove | Always | Onboarding copy. The cards explain themselves. |
| Tree switch "Football 2/32", "Strength 0/22" | Two-segment tab bar with pass counts | keep | Always (needs 2+ trees) | Counts repeat the Progress tab total, which is fine. |
| Subheading "Football: which part?" | Text above the branch chips | keep, reword | Always | Reword to "Football: pick a branch" (concept a). |
| Branch chips "All 2/32", "Ball Control 1/5", "Passing", "Dribbling", "Shooting", "Defending", "Fitness" | Colour-ringed pill buttons with counts | keep | Always | The only place branch counts appear on the home screen. |
| Album disclosure (collapsed) | "Album" row with a chevron | keep, collapsed | Always | Secondary. Stays closed by default. |
| Bottom tab bar: Train, Progress, Menu | Icon and label | keep | Always | Three tabs only. |

## 2. Skills tab frame (Header + Dashboard), shown above section view and All view

Source: src/components/Header.tsx, src/components/Dashboard.tsx, src/App.tsx (render block around line 500)

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Page title "Train" (h1) | Large heading at the top | remove, replace with tree name | Always | Duplicates the tab name. Show "Football" or "Strength" instead. |
| Rank name "Sunday League" and "2 of 32 skills" | Rank name and count | keep | Always | Core progress line. |
| Rank bar and "4 more to reach Academy" | Progress bar with next-rank text | keep | Always | The only rank display on this tab after the Rank disclosure is removed. |
| Tagline "Tap a skill, pass its test, unlock the next one." | Grey line under the title | hide until needed: remove after first pass | Always until first pass | Onboarding copy. |
| Privacy link | Inline link after the tagline | keep | Always | Header.tsx comment says Google checks the home screen links to the privacy policy before it approves sign-in. Do not remove without checking that. The Train home (AreasScreen) has no privacy link today, so raise this with Stefan. |
| "Level: Pick" button | Outline button, right side | hide until needed: show after first pass | Always today | "Pick" is the unset state. Rename unset to "Level: not set" (concept a). |
| Level-up banner "Trained at least 3 days a week for 8 weeks. Do you think you've improved?" | Banner with Yes / Not yet | keep | Only when the player is eligible | Already conditional. |
| "Continue training" card with skill name | Black full-width button | keep | After first pass, when a target exists | One of four places that name the next skill (see Overall). |
| Missions card: label "Missions", "0 of 18 sessions this week", progress bar, checklist of today's sessions, nudge text | Card with checkboxes | keep, rename label to "Today" | When a plan exists; otherwise empty copy "No sessions planned yet. Pass a skill or add one to your plan." | Rename "Missions" (concept a). Shorten the empty copy to one line. |
| "I trained today" toggle button | Outline button | keep | Only when a level is picked | Logs a day without a session. |
| "Progress and challenges" disclosure (collapsed) | Collapsible group that holds the blocks below | keep, collapsed | Always | Keeps the screen short. |

Blocks inside "Progress and challenges":

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| NextUpCard | Card suggesting the next skill | remove | When the target is a session and a suggested skill exists | Duplicates the Continue card, the NEXT UP tag and the section Start button. |
| PracticeBar "This week 0 of 3 training days · Streak 0 weeks" plus 7 day dots | Card | remove from here | When a level is picked | Same data as the Progress tab "This week" card. Keep that one. |
| Second RankProgress card | Rank bar again | remove | Always | Duplicate of the header rank bar. |
| Form card "Form 200 XP", "Form level 2", "Rank: Sunday League", XP bar, "200 XP to the next level" | Card | remove from here | Always | Duplicate of the Progress tab Form card. Keep one. |
| "Overall progress" card with branch bars | Card with "x of y skills" and one bar per branch | remove | Always | Duplicates the Progress tab Branches disclosure and the branch chips on the Train home. |
| "Recent" list "<skill> Passed · Today" | List with dates | hide until needed: show after first session | Always today; empty copy "Train or pass a skill and it shows up here." | Move to Progress if kept. Remove the empty copy. |

## 3. Section view (Skills tab with one branch selected, from a branch chip)

Source: src/components/SectionView.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Branch head: colour dot, "Ball Control", "1 of 5 done" | Heading | keep | When a branch is selected | |
| Next skill row with NEXT UP tag, drill tile and "Ready to train" | Highlighted row | keep | When a next skill exists | |
| "Start" button under the next skill | Primary button | keep | Only when the player has passed 0 skills (showStart) | Once the player has passed one skill, the Continue card does this job. Keep as is. |
| Skill rows: number tile, name, status line ("Passed, bronze mastery", "Ready to train") | List | keep | Always | Status wording follows concept a (mastery). |
| "See all" / "Hide locked" button and locked list | Toggle button | keep | When locked skills exist | |

## 4. Skills tree, All view (no branch selected)

Source: src/components/SkillTree.tsx, src/components/ZoomPane.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| List / Map toggle ("How to show the tree") | Two pressed-state buttons | hide until needed: remove on phone | Only when the layout is stacked (phone or narrow window) | On phone the list is the only layout that works well. Keep the toggle on wide screens. |
| Zoom in, Zoom out, Fit to screen | Buttons over the map | hide until needed: map view only | Map view | Not needed in list view. |
| Zoom hint "Use two fingers to move the map. One finger scrolls the page." | Text | keep, map view only | Map view on touch devices | Shown once per device today (stored hint). Keep. |
| Start tile "GO" and final tile "90'" | Map nodes | keep | Map view | Orientation for the map. |
| Next-up tag on the node | Small tag | keep | Always | |
| Node status text ("Passed, bronze mastery", "Ready to train", "Locked") | Accessible label and visible text | keep | Always | |

## 5. Skill sheet (bottom sheet on phone, side panel on desktop, opened by tapping a skill)

Source: src/components/SkillPanel.tsx, src/components/TestMode.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Status ("Completed", "Ready to train", "Locked") and "Start here" tag | Labels | keep | Always | |
| "Finish these first: <skills>" | Locked-skill reason | keep | When locked | |
| Hint "Pass this skill by taking its test. Start the test, and a pass marks it done." | Paragraph | hide until needed: remove after first pass | Before the first pass | Instructional copy. |
| Drill text ("The drill") and "Show the whole skill / Show less" | Text block | keep | Always | |
| Video (poster, "Play video", offline note) | Embedded player | keep | When the skill has a video | Offline note is needed. |
| Coach's tip | Text | keep | When the skill has a tip | |
| Level target ("Intermediate target") with "Change level", or "Pick your level to see your target" | Text and button | keep | Only when the tree has player levels | Keep. |
| "Watch tutorials on YouTube" | Link | keep | Always | |
| Start test (opens TestMode) with hint "Counts or times the test for you at the pitch." | Primary button | keep | Always | |
| "I passed the test" | Button | keep, rename to match test mode | Always | See the conflict note below. |
| Undo, and "To undo this, first undo: <skills>" | Button and text | keep | After a pass | Data-related: see section c. |
| "Share card" | Button | hide until needed: show after first pass | After a pass | Share is the only use for the card. |
| "Copy link to this skill" | Button | remove from the sheet | Always | Keep on the full skill page only. |
| "Open the full page" | Link | keep | Always | |
| Close / Close skill details | Button | keep | Always | |

Conflict to decide: a pass can be recorded in two places. The "I passed the test" button in the sheet is a manual pass. TestMode has "Mark the skill as passed" after a timed or counted run. Proposal: keep both, use one verb ("Mark passed"), and do not show the sheet button once TestMode has already passed the skill. Stefan and Enzo should confirm this.

Test mode items (opened from Start test): title "Test: <skill>", side picker "Side n of N", goal text ("Get 8 of 10.", "Under 25 s."), Hit / Miss / +1 / Undo last tap / Start again / Stop early, run list "Your times", "Save my time: <time>", "Challenge a mate". Proposal: keep the goal text, Hit/Miss, Save my time. Hide "Challenge a mate" until a time is saved. Remove "+1" if Hit covers it (both add one; the difference is not explained in copy). Remove "Run n of N" when only one run is allowed.

## 6. Skill full page (SkillPage, reached from the sheet's "Open the full page")

Source: src/components/SkillPage.tsx. Not in the issue list, but it is a screen players reach.

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| "Back to the tree" | Link | keep | Always | |
| "You need" / "Nothing. This is where you start." | Section | keep | Always | |
| "What you get" with "N XP for passing this skill" and "You earned N XP" | Section | keep | Always | "XP" is the concept word (concept a). |
| "It opens" and "Nothing more. It is the end of its path." | Section | keep | Always | |
| "Your history": "Passed on <date>" / "Not passed yet", "Trained on N days, last on <date>", "N saved results" | Section | keep | Always | Shows saved data (section c). Keep. |
| "You haven't trained this skill yet." | Empty copy | keep | Before any training | |

## 7. Progress tab

Source: src/components/ProgressScreen.tsx, src/components/PlayerCard.tsx, src/components/DashboardChallenges.tsx, src/components/PersonalBests.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Title "Progress" | Heading | keep | Always | |
| "Share my tree" pill | Primary button | keep | Always | The one share entry for the whole tree. |
| Form card: "Form", "XP total", "Form level 2", bar, "200 XP to the next level", trophy count | Card | keep, rename "Form" to "XP" | Always | Trophy line shows only when there are no ratings. |
| "Your level" card (empty): "Pick your level to see your targets..." and "Pick your level" button | Card | keep | Until a level is picked | Hides itself after pick. |
| "Your level" card (filled): level name, step bars, "Streak: N weeks toward the level test" | Card | keep | After a level is picked | |
| "This week" card: "0 of 3 days", 7 day dots, "3 more days this week to count it toward your streak.", "Streak: 0 weeks" | Card | keep | Always | This is the one streak display. Remove the copy from Skills tab (section 2). |
| Challenges card: "Today" (0 of 1), "This week", "Season: <title>" with bars | Card | keep Today and This week; hide Season until needed | Season shown only while a season runs | Keep "Challenge" for these goals only (concept a). |
| Rank disclosure (collapsed, figure "Sunday League") | Disclosure with rank bar | remove | Always | Duplicate of the Skills-tab header bar. |
| Player card disclosure (collapsed, figure "Overall N") | Disclosure | hide until needed: show after first pass | Needs ratings (levels) | Contents below. |
| Branches disclosure (figure "N skills") with per-branch bars "x of y" | Disclosure | keep | Always | Only per-branch bars after the Skills-tab copy is removed. |
| Personal bests disclosure | Disclosure with best lifts | keep | Strength tree only, when a skill logs weight | Empty copy "Log a weight on any lift in this tree and your bests show here." Hide the disclosure until one weight is logged. |

Player card contents (inside the disclosure):

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Overall rating and "out of N", "Rank", "Worked out on this device..." | Numbers and note | keep | After first pass | |
| Position picker (GK, DEF, MID, FWD) and preferred foot (Left, Right, Both) | Choice buttons | hide until needed: move into an "Edit" sub-view | Always | Only needed for the share image. Saved to the account when signed in (section c). |
| "Only you can see this..." and "Couldn't save your position..." | Notes | keep | Always / on error | |
| "Share my card" and "Clear" | Buttons | keep | After first pass | |
| History line "Overall rating went from N to N, N weeks tracked" | Chart | hide until needed: show after 2 tracked weeks | After 2 weeks | One point is not a history. |
| Trophies "Earned" / "Locked" (21 trophies in src/data/achievements.ts) | Grid | keep, show earned first and collapse locked | Always | Long list. "No trophies yet..." copy stays until the first one. |

## 8. Menu tab

Source: src/components/MenuScreen.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Title "Menu" | Heading | keep | Always | |
| "My plan" | Row | keep | Always | Opens TrainingScreen. |
| "Career" | Row | hide until needed: show after first training day | Always today | Totals are mostly empty for a new player. |
| "Leaderboard" | Row | keep | Only on the football tree when accounts are set up (hasLeaderboard) | Not shown on Strength. Keep. |
| "Settings" | Row | keep | Always | |

My plan and Career screens are reached from here. Their items come from src/i18n/en.ts, not from screenshots.

My plan (TrainingScreen): "Training" tab, "Week" tab, rest days, "Most training per day" with "Less time per day" and "More time per day", routine facts, "Add to my plan" and "Remove from my plan", calendar export ("Add training days to my calendar", reminder note). Proposal: keep the day view, the calendar export and the add/remove buttons. Hide the daily-limit controls until a session does not fit ("n sessions don't fit under your daily limit"). Hide "Week" until a second day is planned.

Career: "Overview" and "Career" view toggle, totals (training days, time trained, longest run, skills passed, missions done, results saved), XP per week, ratings over time, ranks reached. Proposal: keep totals and ranks reached. Hide the charts until two weeks are tracked. "Missions done" becomes "Sessions done" (concept a).

## 9. Settings

Source: src/components/SettingsScreen.tsx

| Item | Today | Verdict | When it appears | Notes |
|---|---|---|---|---|
| Training group: "Your level" with value | Row with chevron | keep | When the tree has levels | Only other place to change level besides the Progress card. |
| Account group: account row (name, email, avatar) and "Sign out" | Rows | keep | When sign-in is configured and the player is signed in | |
| Account group: "Sign in with Google" with sub line | Row | keep | When signed out and sign-in is configured | |
| Account loading skeleton | Placeholder | keep | While loading | |
| Leaderboard profile group: status row (on or off, display name), "Leave the leaderboard" | Rows | keep | Only when signed in and the tree has a leaderboard | Do not hide the "Leave" row while the player is opted in (section c). |
| Progress group: "Copy my progress" | Row | keep | Always | Only backup for signed-out players (section c). |
| Progress group: "Reset everything" (tap twice) with sub "Clears all your Football progress" | Danger row | keep, move to the bottom of the group | Always | Keep the two-tap confirm. |
| Appearance group: Auto ("Same as your phone"), Light, Dark (radio rows) | Three radio rows | hide until needed: one row "Appearance: Auto" that opens the choice | Always | Most players never open it. |
| Language group: "Same as your phone" plus one row per language | Radio rows | hide until needed: one row "Language: <current>" | Always | Most players never open it. |
| About group: "Privacy policy" (sub line) | Link | keep | Always | Required (see the privacy note in section 2). |
| About group: "Send feedback" (sub line), opens a mail draft | Link | keep | Always | |
| About group: "Videos" static row (sub line "From creators on YouTube...") | Non-clickable row | remove | Always | No action. Move the attribution text into the video sheet, next to the existing "Video needs internet" line. |
| About group: "Version <number>" | Row | keep, move to the very bottom | Always | Support needs it. |

## (a) Concepts with more than one name

Each row lists where the names are used now (en.ts keys) and one proposed word. The proposal is a single word for the concept in player-facing copy. Code names (for example "rung" and "tier") stay internal.

| Concept | Names in use now (en.ts) | Proposed single word | Notes |
|---|---|---|---|
| Whole game (Football, Strength) | "tree" (tabs, treeSwitch), "skill tree", "Your dashboard", "Football" | tree | "Skill tree" stays only in the tagline. |
| A node you train | "skill" (most copy), "exercise" (training.exercises, setsReps), "drill" (panel.drill) | skill | "Exercise" stays only for the items inside a session. |
| Passing a skill's test | "pass", "passed", "Pass the test", "Test passed!", "I passed", "Mark the skill as passed", "level test" | passed (state), test (action) | Use "Take the test" for the action. Drop "pass" as a verb in copy. |
| Mastery levels | "mastery" (tree.mastery, masteryWord), "bronze / silver / gold mastery" | mastery | Drop "tier" from any copy. |
| Area of a tree | "area" (areas.hint, tabs.areas "Train"), "part" (areas.branches "which part?"), "section" (SectionView, "Section view" in code) | branch | Use "branch" everywhere. |
| Tree progression name | "rank" (dashboard.rank, progressScreen.rankLabel), "level" (header.level, nextUp), "Your rank", "Ranks reached" | rank | Example: "Sunday League". |
| Player's chosen level | "level" (header.level "Level: Pick", progressScreen.yourLevel), "Pick your level", "level test", "Level up question", "Know your level" | level | Four uses of "level" overlap (see next rows). Resolve by giving each a different word. |
| XP progression | "Form" (xp.form), "Form level N" (xp.level), "XP" (xp.total), "XP level" in code | XP | Drop "Form" and "Form level". Show total XP and "N XP to the next level". |
| One workout | "mission" (dashboard.missions, career.missionsDone), "session" (training.sessionOf, sessionLevel), "routine" (training.routine), "exercises" | session | Replace "Missions" with "Today" on the home card and "Missions done" with "Sessions done". |
| Weekly schedule | "plan" (tabs.plan "My plan", addToPlan), "routine" | plan | |
| A counted training day | "training day" (practice.trainingDays), "Trained" (dashboard.trained, dayDone), "trained today" (practice.train), "practice" (code) | training day | "Trained" stays as the day state word only. |
| Consecutive weeks | "streak" (progressScreen.streak, practice.streak), "run" (career.longestStreak "Longest run of 3-day weeks") | streak | Use "streak" in the career copy too. |
| Achievements | "trophy" (xp.trophies, playerCard.noTrophies), "achievement" (code) | trophy | |
| Time-limited goals | "challenge" (dashboard.challenges, challengeDaily), "season" (challengeSeason), "Challenge a mate" (testMode.challenge, challenge.*) | challenge (goals), send (for the share message) | "Challenge a mate" becomes "Send a challenge". |
| Skill status | "Completed" (panel.status.done), "Passed" (tree.passed), "Done" (dashboard.missionDone, challengeDone), "Ready to train" (panel.status.available), "Locked" | Passed, Ready, Locked | "Done" is used for missions and challenges. Keep "Done" only for checkbox-like items. |
| Sharing | "Share my tree", "Share my card", "Share page", "Copy my progress", "Copy link to this skill" | Share (images), Copy (text and links) | |
| Progress | Tab "Progress" (tabs.progress), group "Progress" in Settings (settings.progress, which holds copy and reset), "Overall progress" card | Progress | Rename the Settings group to "Data". Rename "Overall progress" to "Branches" or remove. |
| Training | Tab "Train" (tabs.areas), page title "Train" (header.train), tab "Skills" (tabs.train, not in the tab bar), verb "train" | Train (tab), Skills (not used) | Remove "Skills" from the code path if it is not shown. |

## (b) Settings most players never change

| Setting | Today | Proposed default | Verdict | Notes |
|---|---|---|---|---|
| Appearance | Auto, Light, Dark rows | Auto (same as phone) | hide until needed (one row) | Auto is already the default. |
| Language | "Same as your phone" plus list | Phone language | hide until needed (one row) | Show the current language only. |
| Your level | Row under Training | Not set until the player asks | keep | Changes rarely, but it drives targets. |
| Copy my progress | Row under Progress | not applicable | keep | Backup path (section c). |
| Reset everything | Danger row | not applicable | keep, bottom of group | Two-tap confirm. |
| Leaderboard profile | Group, only when signed in | Off (not on the board) | keep | Opt-in is off by default already. |
| Send feedback | Link under About | not applicable | keep | |
| Privacy policy | Link under About | not applicable | keep | Required (section 2). |
| Videos (static row) | Non-clickable | not applicable | remove | No action. |
| Version | Row under About | not applicable | keep, bottom | Support needs it. |

## (c) Data-safety notes: do not remove without a migration

Saved on this device (localStorage, read and written in src/lib and src/components):

- Passed skills: src/lib/progress.ts (storageKey, saveProgress). Core data. Never rename the key.
- Player level and step: src/lib/progress.ts (playerLevelKey, playerStepKey). Removing the level UI must not delete these.
- Training sessions: src/lib/sessions.ts. Guarded by cleanSessions on load.
- Test results: src/lib/results.ts. Guarded by cleanResults on load. Shown on the skill page as "saved results".
- Weight log (Strength): src/lib/lifts.ts. Guarded by cleanLiftLog. Feeds personal bests.
- Rating history (player card history): src/lib/ratingHistory.ts. Written on each change. Keep writing it even when the Player card is hidden, or the history starts with a gap later.
- Streak and training days: src/lib/streak.ts (daysKey, stateKey).
- Plan picks: src/components/usePlan.ts (addedKey).
- XP events: src/lib/xpSync.ts. XP amounts are stored per event (src/data/xp.ts comment), so changing a value there does not change old data. Trophy ids stored in XP events must stay valid. Do not rename trophy ids.
- Active tree, theme, local owner, welcome skip, zoom hint: src/lib/activeTree.ts, src/lib/theme.ts, src/lib/localOwner.ts, src/lib/welcome.ts, src/components/ZoomPane.tsx.

Rule for this pass: hiding a screen or row hides UI only. It must not stop any of the writes above. Removing a row is safe for stored data only if the write path stays.

Stored on the server (account sync, Supabase; see src/auth and src/lib/useLeaderboardProfile):

- Account progress sync (useCloudSync, called from src/App.tsx). Signed-in players depend on it.
- Leaderboard profile: display name, country, opt-in. Removing the leaderboard UI does not delete these rows. A player who is opted in must still be able to leave, so keep the "Leave the leaderboard" row whenever the leaderboard can be reached from Settings.
- Player card position and foot: saved to the account when signed in. Hiding the card keeps the data; clearing it must still work.
- Account deletion (AccountDialog) deletes the account and its progress. Keep this path.

Other:

- "Copy my progress" is the only export for signed-out players. The sign-in dialog says progress is lost if the browser data is cleared (signIn.skipWarning). Keep the copy action.
- The Google sign-in check needs a privacy link on the home screen (Header.tsx comment). The Settings privacy row does not cover that. Keep a link on the Skills tab.
- Before removing any feature that collects or stores data, check the wording of the privacy page (public privacy.html, not read in this pass). It lists what is saved, so it must not describe a feature that no longer exists, or miss one that still does.

## Next steps

1. Stefan and Enzo mark each row keep, hide, or remove, and resolve the test-pass conflict in section 5.
2. Confirm the privacy link and privacy-page wording (section c) before any change to the Skills tab header or About group.
3. Implement in one follow-up PR per screen, starting with the Skills-tab duplicates (section 2), since that removes the most copy with the least risk.
