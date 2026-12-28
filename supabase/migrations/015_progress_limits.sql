-- 015: size limits for public.progress. Without them one account could fill the database, which would stop
-- saving for everyone: the app writes this table directly, so anything with a sign-in token can too.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run. Running it twice is safe.
-- It needs 001, 003 and 004.
--
--  1. The tree. 001 took any text of 1 to 64 characters, so one account could keep unlimited rows. Now only the
--     trees that exist are accepted (the same list as 009 and 010). Adding a tree means adding it here too.
--  2. The size. 001, 003 and 004 limit how many entries each list has, not how long an entry is. Each list now
--     also has a size limit in bytes, well above the largest list the app can save.
--
-- The constraints are NOT VALID, so rows already stored are not re-checked until they are next saved.

alter table public.progress drop constraint if exists progress_known_tree;
alter table public.progress add constraint progress_known_tree
  check (tree_id in ('football', 'weights')) not valid;

alter table public.progress drop constraint if exists progress_done_size;
alter table public.progress add constraint progress_done_size
  check (octet_length(array_to_string(done, ',')) <= 20000) not valid;

alter table public.progress drop constraint if exists progress_lift_log_size;
alter table public.progress add constraint progress_lift_log_size
  check (octet_length(lift_log::text) <= 400000) not valid;

alter table public.progress drop constraint if exists progress_results_size;
alter table public.progress add constraint progress_results_size
  check (octet_length(results::text) <= 400000) not valid;

alter table public.progress drop constraint if exists progress_sessions_size;
alter table public.progress add constraint progress_sessions_size
  check (octet_length(sessions::text) <= 400000) not valid;
