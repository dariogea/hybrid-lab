-- Hybrid Lab · base de datos de cuentas (Supabase)
-- Pega este archivo entero en Supabase → SQL Editor → New query → Run.

create table if not exists public.docs (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  path       text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);

-- Cada usuario solo puede ver y modificar sus propias filas.
alter table public.docs enable row level security;
drop policy if exists "docs_own" on public.docs;
create policy "docs_own" on public.docs
  for all to authenticated
  -- (select auth.uid()) se evalúa una vez por consulta, no por fila
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Borrar la propia cuenta desde la app (borra también sus filas por el "on delete cascade").
create or replace function public.delete_user()
returns void language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_user() from public, anon;
grant execute on function public.delete_user() to authenticated;

-- Función interna de Supabase: que no la puedan ejecutar los clientes
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- ---------- Ranking público (v35) ----------
-- Opcional: cada usuario decide aparecer. Solo alias, país, región y puntos de temporada.
create table if not exists public.leaderboard (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  alias      text not null check (char_length(alias) between 2 and 24),
  pais       text check (pais ~ '^[A-Z]{2}$'),
  region     text check (char_length(region) <= 40),
  season     text not null check (season ~ '^T[1-4] [0-9]{4}$'),
  lp         integer not null check (lp between 0 and 20000),
  tier       smallint not null check (tier between 0 and 9),
  ses30      smallint not null default 0 check (ses30 between 0 and 200),
  updated_at timestamptz not null default now()
);
alter table public.leaderboard enable row level security;
revoke all on public.leaderboard from anon, authenticated;
grant select on public.leaderboard to anon, authenticated;
grant insert, update, delete on public.leaderboard to authenticated;
create policy lb_read   on public.leaderboard for select to anon, authenticated using (true);
create policy lb_insert on public.leaderboard for insert to authenticated with check ((select auth.uid()) = user_id);
create policy lb_update on public.leaderboard for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy lb_delete on public.leaderboard for delete to authenticated using ((select auth.uid()) = user_id);
create index if not exists leaderboard_season_lp on public.leaderboard (season, lp desc);
create index if not exists leaderboard_season_pais_lp on public.leaderboard (season, pais, lp desc);
create index if not exists leaderboard_season_pais_region_lp on public.leaderboard (season, pais, region, lp desc);
create or replace function public.leaderboard_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke execute on function public.leaderboard_touch() from public, anon, authenticated;
create trigger leaderboard_touch before insert or update on public.leaderboard for each row execute function public.leaderboard_touch();

-- ---------- Freemium (v40): derechos Pro y estadísticas anónimas ----------
create table if not exists public.entitlements (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan       text not null default 'free' check (plan in ('free','pro','founder','gift')),
  source     text check (source in ('legacy','apple','google','web','gift','manual')),
  expires_at timestamptz,
  legacy     boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.entitlements enable row level security;
revoke all on public.entitlements from anon, authenticated;
grant select on public.entitlements to authenticated;
create policy ent_read_own on public.entitlements for select to authenticated using ((select auth.uid()) = user_id);
-- Sin políticas de escritura: escribirá una Edge Function cuando haya pagos.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.mark_legacy_users() returns integer
language sql security invoker set search_path = '' as $$
  with ins as (
    insert into public.entitlements (user_id, plan, source, legacy)
    select u.id, 'free', 'legacy', true from auth.users u
    on conflict (user_id) do update set legacy = true, updated_at = now()
    returning 1
  ) select count(*)::int from ins;
$$;
revoke execute on function private.mark_legacy_users() from public, anon, authenticated;

create table if not exists public.usage_counts (
  id       bigint generated always as identity primary key,
  day      date not null check (day between date '2026-01-01' and current_date),
  feature  text not null check (feature ~ '^[a-z0-9_]{2,32}$'),
  n        integer not null check (n between 1 and 500),
  ver      text check (char_length(ver) <= 8),
  platform text not null default 'web' check (platform in ('web','ios','android')),
  created_at timestamptz not null default now()
);
alter table public.usage_counts enable row level security;
revoke all on public.usage_counts from anon, authenticated;
grant insert (day, feature, n, ver, platform) on public.usage_counts to anon, authenticated;
create policy usage_insert on public.usage_counts for insert to anon, authenticated with check (true);
create index if not exists usage_counts_day_feature on public.usage_counts (day, feature);

-- ---------- Ranking v69: identificador anónimo, freno de LP y user_id oculto ----------
alter table public.leaderboard add column if not exists pid text check (pid ~ '^[a-z0-9]{6,32}$');
alter table public.leaderboard alter column pid set default ('p' || substr(md5(gen_random_uuid()::text), 1, 15));
create unique index if not exists leaderboard_pid_key on public.leaderboard (pid);
create or replace function public.leaderboard_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.season = new.season and new.lp > old.lp then
    new.lp := least(new.lp, old.lp + greatest(2000, ceil(2000 * extract(epoch from (now() - old.updated_at)) / 86400.0)::int));
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.leaderboard_touch() from public, anon, authenticated;
-- El cliente nunca lee user_id: publica con update (RLS limita a la fila propia) o insert.
revoke select on public.leaderboard from anon, authenticated;
grant select (pid, alias, pais, region, season, lp, tier, ses30, updated_at) on public.leaderboard to anon, authenticated;
