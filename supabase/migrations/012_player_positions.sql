-- 012: more player card positions (GK, RB, LB, CB and the rest). The old DEF, MID and FWD stay valid.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run. Running it twice is safe.
-- It needs 008. Run it BEFORE the app version that writes it is merged: main deploys itself.

alter table public.player_cards drop constraint if exists player_cards_player_position_check;
alter table public.player_cards
  add constraint player_cards_player_position_check
  check (player_position in ('GK', 'DEF', 'MID', 'FWD', 'RB', 'LB', 'CB', 'RWB', 'LWB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'CF', 'ST'));
