# Supabase setup

Accounts are optional. Without them the app saves progress in the browser, like before.
Signing in with Google syncs progress across devices. Plan: issue #5.

## One-time setup (Stefan)

1. **Create the project.** At supabase.com, sign in with GitHub, click **New project**.
   Name it `skill-tree`, pick the region closest to your players, save the database password somewhere safe.
2. **Create the table.** In the project: **SQL Editor → New query**, paste all of
   `migrations/001_progress.sql`, click **Run**. Running it twice is safe.
   Then do the same with `migrations/002_delete_account.sql`, which lets players delete their own account in the app,
   and `migrations/003_lift_log_and_results.sql`, which saves the lift log and test results to the account.
   Run 003 before the app version that uses it goes live, or loading and saving progress fails.
   Then `migrations/004_sessions.sql`, which saves which skills were trained each day. Same rule: run it before
   merging the code that uses it, because `main` deploys itself.
3. **Google sign-in.**
   - In Google Cloud Console, create an OAuth client (type: Web application).
     Authorised redirect URI: the callback URL Supabase shows under
     **Authentication → Sign In / Providers → Google** (it ends in `/auth/v1/callback`).
   - Paste the Google client ID and secret into that Supabase Google provider and turn it on.
4. **Allowed URLs.** **Authentication → URL Configuration**:
   - Site URL: `https://skill-tree-5y8k.vercel.app`
   - Redirect URLs: `https://skill-tree-5y8k.vercel.app/**` and
     `https://skill-tree-*-gjinistefan00-lgtm.vercel.app/**` (PR previews) and
     `http://localhost:5173/**` (local dev).
5. **Keys in Vercel.** From **Project Settings → API**, copy the Project URL and the `anon` public key.
   In Vercel: **skill-tree → Settings → Environment Variables**, add for Production and Preview:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   Then redeploy.
6. **Local dev.** Put the same two lines in `.env.local` in the repo root. It is git-ignored.

Never put the `service_role` key anywhere in this app. It bypasses all security rules.

## What's stored

One row per player per tree in `public.progress`: finished skill ids, chosen player level,
training check-in days, the streak state, the lift log and test results (the last two since 003). Row-level security means a signed-in player can only read and
write their own rows, and signed-out visitors can read nothing. Deleting a user deletes their rows.

Players delete their own account from the app (tap their name, then **Delete account**). That calls
`public.delete_my_account()`, which deletes only the signed-in caller's user, and their rows with it.

## Leaderboard (005)

`profiles` (display name, country, continent, city, hemisphere, opt-in), `leaderboard_scores` (filled by a trigger on `progress`, never by the app) and `leaderboard_reports`. Players read only their own profile; nobody reads scores or reports directly. The ranking comes from `public.leaderboard(...)`, which returns opted-in players only and never the city. The Report button in the app calls `report_row(row_key, reason)`, and admins read the reports through `admin_list_reports`. Run 005 before the app version that uses it ships. The SQL is tested with `npm test` (`supabase/tests/`), which runs the migrations in an in-memory Postgres.

## Player card and ratings (008, 010, 011, 012)

`player_cards` (position and preferred foot, with when each was last changed) and `rating_snapshots` (one row per player, tree and week). Players read only their own rows, and the leaderboard never shows them. Snapshots are written through `save_rating_snapshots()`.

Set up (once, in the SQL editor, in this order, each before the app version that uses it ships):

1. `migrations/008_ratings.sql`: the two tables. Needs 001.
2. `migrations/010_ratings_fixes.sql`: without it, saving a card that already exists fails with "permission denied". It also limits snapshots to real weeks and known trees.
3. `migrations/011_player_card_stamps.sql`: the two "last changed" times, so the newer change wins across devices.
4. `migrations/012_player_positions.sql`: allows the detailed positions (GK, RB, CB and the rest).

Running 010, 011 or 012 twice is safe. If you ever run 008 again, run 010 and 011 again right after: 008 puts back the older `save_rating_snapshots()` and takes away the write permissions 010 and 011 added, so card saves fail.

## Report emails (notify-report)

`supabase/functions/notify-report` emails the admins for every new report. It needs migration 006 first (it counts open reports by `status`). At most 10 emails an hour, then one summary email, then none until the hour passes. The email is plain text: report id, reported player's name, the reason, the open count and a link to `/#admin`. It has no reporter and no user id.

Set up (once, by an admin):

1. Resend: make an API key, and a sender it allows. The free test sender only delivers to the Resend account owner, so mailing two people needs a verified domain, or one address that forwards to the other.
2. `supabase secrets set WEBHOOK_SECRET=<long random> RESEND_API_KEY=<key> ADMIN_EMAILS=a@x.com,b@y.com EMAIL_FROM="Skill Tree <reports@your-domain>" APP_URL=https://<the app address>`
3. `supabase functions deploy notify-report --no-verify-jwt` (the webhook proves itself with the secret instead of a login).
4. Dashboard, Database, Webhooks: new webhook on table `leaderboard_reports`, event Insert, type Supabase Edge Function, function `notify-report`, with the HTTP header `x-webhook-secret: <the same WEBHOOK_SECRET>`.

A failed email does not fail the report. The webhook is asynchronous, so a mail outage only delays the email; the report still shows on the admin page. Tested in `supabase/tests/notifyReport.test.ts` (the parts that need no network).

## Admin reports (006)

`admins` (who may read reports), report `status` (open, dismissed, actioned), and `leaderboard_hidden` (rows an admin hid; kept per account, so deleting a profile and joining again does not bring a row back). `leaderboard()` skips hidden players. Admins use `admin_list_reports`, `admin_resolve_report` and `admin_unhide`; each refuses anyone not in `admins` and none returns a user id. A resolved report no longer blocks the same player reporting the same row again. After running 006, add the two admins by hand in the SQL editor: `insert into public.admins (user_id) values ('<enzo uuid>'), ('<stefan uuid>');`. Run 006 on the live project before the app version that uses it ships, because `main` deploys itself. Tested in `supabase/tests/admin.test.ts`.

## Own achievements (013)

`own_achievements` holds the trophies and skills players add themselves in the Career view. Players read their own rows and write through `save_own_achievements()`, which keeps at most 100 live entries and 5000 rows in total (deleted ones included) per player and sport; a deleted entry stays as an empty row so it is not restored by another device. Its XP (50 each, at most 10) is worked out in the app, is never written to `xp_events` and is not read by the leaderboard. Run `migrations/013_own_achievements.sql` to sync them across devices. Until then they are saved in the browser only. Then run `migrations/014_own_achievements_errors.sql`, which makes `save_own_achievements()` skip an entry with a missing id or a bad value instead of failing the whole save.

## Size limits (015)

Run `migrations/015_progress_limits.sql`. It stops one account from filling the database: `public.progress` accepts only the trees that exist, and each of its lists has a size limit. A new tree has to be added to the list in a new migration, run **before** the app version with that tree goes live, or saving it fails.

## Free plan

Free projects pause after a week with no activity. If sign-in stops working, open the project
in Supabase and click **Restore**.
