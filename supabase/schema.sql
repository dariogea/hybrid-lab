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
