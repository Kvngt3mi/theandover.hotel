-- Run once in the Supabase SQL Editor if you already ran 001_schema.sql before the Car hire page was added.
-- It lets reception staff edit the Car hire page (managers can already).
create or replace function public.kv_can_write(k text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r public.app_role := public.app_role();
begin
  if r = 'guest' then return false; end if;
  if r = 'manager' then return true; end if;
  return case
    when k = 'settings'               then true   -- field limits are enforced by kv_guard below
    when k = 'spacats'                then r = 'spa'
    when k = 'content.gymEquipment'   then r = 'gym'
    when k = 'content.halls'          then r = 'events'
    when k in ('content.info','content.amenities','content.cars') then r = 'reception'
    else false
  end;
end $$;
