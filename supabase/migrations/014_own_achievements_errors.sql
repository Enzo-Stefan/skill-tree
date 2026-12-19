-- Skip an entry with a missing id or a bad value instead of aborting the whole save.
create or replace function public.save_own_achievements(p_tree_id text, p_items jsonb) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  e       jsonb;
  changed integer := 0;
  n       integer;
  v_gone  boolean;
  v_at    timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Sign in to save achievements.' using errcode = '28000';
  end if;
  if p_tree_id is null or p_tree_id not in ('football', 'weights') then
    raise exception 'Unknown tree.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 500 then
    raise exception 'Send at most 500 achievements at a time.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('save_own_achievements:' || auth.uid()::text, 0));

  for e in select * from jsonb_array_elements(p_items) loop
    begin
      v_gone := (e ->> 'deleted')::boolean;
      v_at := (e ->> 'createdAt')::timestamptz;
      if v_gone is null or v_at is null or not isfinite(v_at) then
        continue;
      end if;

      if not exists (select 1 from public.own_achievements x where x.user_id = auth.uid() and x.tree_id = p_tree_id and x.id = e ->> 'id') then
        if not v_gone and (select count(*) from public.own_achievements x where x.user_id = auth.uid() and x.tree_id = p_tree_id and not x.deleted) >= 100 then
          continue;
        end if;
        if (select count(*) from public.own_achievements x where x.user_id = auth.uid() and x.tree_id = p_tree_id) >= 5000 then
          continue;
        end if;
      end if;

      insert into public.own_achievements as x (user_id, tree_id, id, title, description, created_at, deleted)
      values (auth.uid(), p_tree_id, e ->> 'id',
              case when v_gone then '' else e ->> 'title' end,
              case when v_gone then '' else coalesce(e ->> 'description', '') end,
              least(v_at, now()), v_gone)
      on conflict (user_id, tree_id, id) do update
         set deleted = true, title = '', description = ''
       where excluded.deleted and not x.deleted;
      get diagnostics n = row_count;
      changed := changed + n;
    exception when check_violation or not_null_violation or invalid_parameter_value or invalid_text_representation or invalid_datetime_format or datetime_field_overflow or invalid_time_zone_displacement_value or string_data_right_truncation then
      continue;
    end;
  end loop;
  return changed;
end;
$$;

revoke all on function public.save_own_achievements(text, jsonb) from public, anon;
grant execute on function public.save_own_achievements(text, jsonb) to authenticated;
