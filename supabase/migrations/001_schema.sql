-- =====================================================================
-- The Andover Hotel: database schema, access rules and realtime.
-- Run once in the Supabase SQL Editor (or with `supabase db push`).
-- Safe to read top to bottom; every section is commented.
-- =====================================================================

-- 1. Roles and profiles ------------------------------------------------
do $$ begin
  create type public.app_role as enum ('guest','reception','restaurant','spa','gym','events','manager');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        public.app_role not null default 'guest',
  full_name   text not null default '',
  phone       text not null default '',
  email       text not null default '',
  created_at  timestamptz not null default now()
);

-- Every new (non-anonymous) sign-up gets a profile with the role "guest".
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.is_anonymous, false) then return new; end if;
  insert into public.profiles (id, full_name, phone, email)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          coalesce(new.raw_user_meta_data->>'phone', ''),
          coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- The caller's role. Anonymous visitors count as "guest".
create or replace function public.app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'guest'::public.app_role)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.app_role() <> 'guest'
$$;

-- Only a manager can give someone a staff role (after the first manager exists).
create or replace function public.set_staff_role(p_email text, p_role public.app_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() <> 'manager' then raise exception 'Only a manager can change roles'; end if;
  update public.profiles set role = p_role where lower(email) = lower(p_email);
  if not found then raise exception 'No account with that email. Ask them to sign up first.'; end if;
end $$;
revoke all on function public.set_staff_role(text, public.app_role) from public, anon;
grant execute on function public.set_staff_role(text, public.app_role) to authenticated;

alter table public.profiles enable row level security;
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.app_role() in ('manager','reception'));
-- People may edit only their own name and phone. Nobody can edit their own role.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 2. Data tables -------------------------------------------------------
-- The site stores each list (orders, reservations, menu ...) as rows in "records",
-- and single values (settings, page content) in "kv". This keeps the site's own
-- data code unchanged and lets staff dashboards update in real time.
create table if not exists public.records (
  collection  text        not null,
  id          text        not null,
  data        jsonb       not null default '{}'::jsonb,
  owner       uuid        default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists records_owner_idx   on public.records (owner);
create index if not exists records_created_idx on public.records (collection, created_at desc);

create table if not exists public.kv (
  key         text primary key,
  value       jsonb       not null default 'null'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid        default auth.uid()
);

-- 3. Who may do what ----------------------------------------------------
-- Collections everyone can read (the public website needs them).
create or replace function public.coll_public_read(c text) returns boolean
language sql immutable as $$ select c in ('menu','sections','catalogue','rooms','packages') $$;

-- Collections a guest (including anonymous visitors) may create rows in, and later read their own rows of.
create or replace function public.coll_guest_insert(c text) returns boolean
language sql immutable as $$ select c in ('reservations','orders','chats','feedback','spaclicks','log') $$;
create or replace function public.coll_guest_own_read(c text) returns boolean
language sql immutable as $$ select c in ('reservations','orders','chats','feedback','payments') $$;

-- Which staff roles may read and change each collection.
create or replace function public.staff_can(c text, d jsonb) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r public.app_role := public.app_role();
begin
  if r = 'guest' then return false; end if;
  if r = 'manager' then return true; end if;
  return case c
    when 'orders'       then r = 'restaurant'
    when 'menu'         then r = 'restaurant'
    when 'sections'     then r = 'restaurant'
    when 'catalogue'    then r = 'restaurant'
    when 'chats'        then r in ('restaurant','reception')
    when 'reservations' then r = 'reception' or (r = 'events' and d->>'kind' = 'event')
    when 'members'      then r in ('reception','gym')
    when 'visits'       then r in ('reception','gym')
    when 'payments'     then r in ('reception','gym')
    when 'feedback'     then r in ('reception','restaurant')
    when 'spaclicks'    then r = 'spa'
    when 'log'          then false
    else false
  end;
end $$;

-- Payments are written only by the server (service role, after the payment company confirms).
create or replace function public.staff_can_write(c text, d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select c <> 'payments' and public.staff_can(c, d)
$$;

alter table public.records enable row level security;
drop policy if exists records_select on public.records;
create policy records_select on public.records for select to anon, authenticated using (
  public.coll_public_read(collection)
  or (owner = auth.uid() and public.coll_guest_own_read(collection))
  or public.staff_can(collection, data)
);
drop policy if exists records_insert on public.records;
create policy records_insert on public.records for insert to authenticated with check (
  (public.coll_guest_insert(collection) and owner = auth.uid())
  or public.staff_can_write(collection, data)
);
drop policy if exists records_update on public.records;
create policy records_update on public.records for update to authenticated
  using (
    (owner = auth.uid() and collection in ('chats','reservations','orders'))
    or public.staff_can_write(collection, data)
  )
  with check (
    (owner = auth.uid() and collection in ('chats','reservations','orders'))
    or public.staff_can_write(collection, data)
  );
drop policy if exists records_delete on public.records;
create policy records_delete on public.records for delete to authenticated
  using (public.staff_can_write(collection, data));

-- Extra safety on every write:
--  * a guest can never take over someone else's row or change who owns it
--  * a guest can only create a request/order that is "new" and unpaid
--  * a guest can only change their own request/order to "cancelled" (and only while it is still new)
create or replace function public.records_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare staff boolean := public.is_staff(); s_old text; s_new text;
begin
  new.updated_at := now();
  -- Changes made by the project owner in the SQL editor, or by the server's service key, are not restricted here.
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    if not staff then
      new.owner := auth.uid();
      if new.collection in ('reservations','orders') then
        s_new := lower(coalesce(new.data->>'status','new'));
        if s_new <> 'new' then raise exception 'New requests must start as "new"'; end if;
        new.data := (new.data - 'paid' - 'paidAt' - 'payment' - 'payStatus' - 'depositPaid')
                    || jsonb_build_object('status', coalesce(new.data->>'status', 'new'));
      end if;
    elsif new.owner is null then
      new.owner := auth.uid();
    end if;
    return new;
  end if;
  -- UPDATE
  new.collection := old.collection; new.id := old.id; new.created_at := old.created_at; new.owner := old.owner;
  if not staff and new.collection in ('reservations','orders') then
    s_old := lower(coalesce(old.data->>'status','')); s_new := lower(coalesce(new.data->>'status',''));
    if s_new <> s_old and not (s_new = 'cancelled' and s_old = 'new') then
      raise exception 'You can only cancel a request that is still new';
    end if;
    -- everything except status and history must stay exactly as it was
    if (new.data - 'status' - 'history') <> (old.data - 'status' - 'history') then
      raise exception 'You cannot change the details of a submitted request';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists records_guard_trg on public.records;
create trigger records_guard_trg before insert or update on public.records
  for each row execute function public.records_guard();

-- kv: public to read, staff to change. Keys starting with "_" are private (never readable by the public).
alter table public.kv enable row level security;
drop policy if exists kv_select on public.kv;
create policy kv_select on public.kv for select to anon, authenticated using (
  left(key, 1) <> '_' or public.app_role() = 'manager'
);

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

drop policy if exists kv_insert on public.kv;
create policy kv_insert on public.kv for insert to authenticated with check (public.kv_can_write(key));
drop policy if exists kv_update on public.kv;
create policy kv_update on public.kv for update to authenticated
  using (public.kv_can_write(key)) with check (public.kv_can_write(key));
drop policy if exists kv_delete on public.kv;
create policy kv_delete on public.kv for delete to authenticated using (public.app_role() = 'manager');

-- Only the manager may change money and alert settings, whatever else staff edit in "settings".
create or replace function public.kv_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text; protected text[] := array['payGateway','depositPercent','gymFee','payRule','vatPercent','reminderMinutes','escalateMinutes','logoSeason'];
begin
  new.updated_at := now(); new.updated_by := auth.uid();
  if new.key = 'settings' and auth.uid() is not null and public.app_role() <> 'manager' then
    foreach k in array protected loop
      if (case when tg_op = 'INSERT' then null else old.value->k end) is distinct from (new.value->k) then
        if tg_op = 'INSERT' and new.value->k is null then continue; end if;
        raise exception 'Only the manager can change "%"', k;
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists kv_guard_trg on public.kv;
create trigger kv_guard_trg before insert or update on public.kv
  for each row execute function public.kv_guard();

-- Table privileges (Supabase normally adds these itself; stated here so nothing depends on defaults).
-- Row level security above still decides which rows each person can touch.
grant select on public.records, public.kv to anon;
grant select, insert, update, delete on public.records, public.kv to authenticated;
grant select on public.profiles to authenticated;
grant all on public.records, public.kv, public.profiles to service_role;

-- 4. Realtime (live dashboard updates) ----------------------------------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.records; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.kv;      exception when duplicate_object then null; end;
  end if;
end $$;

-- 5. Helpers used by the website ------------------------------------------
-- Change a few settings without overwriting the rest (the manager-only limits in kv_guard still apply).
create or replace function public.kv_merge(p_key text, p_patch jsonb) returns void
language sql security invoker set search_path = public as $$
  insert into public.kv (key, value) values (p_key, p_patch)
  on conflict (key) do update set value = public.kv.value || excluded.value
$$;
revoke all on function public.kv_merge(text, jsonb) from public, anon;
grant execute on function public.kv_merge(text, jsonb) to authenticated;

-- Lets a guest delete their own account (their requests stay on file, unlinked from them).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if public.app_role() <> 'guest' then raise exception 'Staff accounts are removed by the manager'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
