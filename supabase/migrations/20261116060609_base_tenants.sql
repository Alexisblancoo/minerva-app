create schema if not exists private;

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  telefono_contacto text not null,
  estado_suscripcion text not null default 'piloto'
    check (estado_suscripcion in ('piloto', 'activo', 'suspendido')),
  vigencia_hasta date,
  created_at timestamptz not null default now()
);

create table public.tenant_users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('dueno', 'recepcion')),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index tenant_users_user_id_idx on public.tenant_users (user_id);

create or replace function private.tenant_ids_del_usuario()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select tu.tenant_id
  from public.tenant_users as tu
  where tu.user_id = (select auth.uid()) and tu.activo
$$;

create or replace function private.rol_en_tenant(p_tenant_id uuid)
returns text
language sql stable security definer
set search_path = ''
as $$
  select tu.rol
  from public.tenant_users as tu
  where tu.user_id = (select auth.uid()) and tu.tenant_id = p_tenant_id and tu.activo
  limit 1
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke execute on function private.tenant_ids_del_usuario() from public, anon;
revoke execute on function private.rol_en_tenant(uuid) from public, anon;
grant execute on function private.tenant_ids_del_usuario() to authenticated;
grant execute on function private.rol_en_tenant(uuid) to authenticated;

alter table public.tenants enable row level security;
alter table public.tenant_users enable row level security;

revoke all on public.tenants, public.tenant_users from anon;
grant select on public.tenants, public.tenant_users to authenticated;
revoke insert, update, delete on public.tenants, public.tenant_users from authenticated;
grant update (nombre, telefono_contacto) on public.tenants to authenticated;

create policy tenants_select_member on public.tenants
  for select to authenticated
  using (id in (select private.tenant_ids_del_usuario()));

create policy tenants_update_owner on public.tenants
  for update to authenticated
  using (private.rol_en_tenant(id) = 'dueno')
  with check (private.rol_en_tenant(id) = 'dueno');

create policy tenant_users_select_self_or_owner on public.tenant_users
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.rol_en_tenant(tenant_id) = 'dueno'
  );