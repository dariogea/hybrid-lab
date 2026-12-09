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
