alter table public.player_cards drop constraint if exists player_cards_player_position_check;
alter table public.player_cards
  add constraint player_cards_player_position_check
  check (player_position in ('GK', 'DEF', 'MID', 'FWD', 'RB', 'LB', 'CB', 'RWB', 'LWB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'CF', 'ST'));
