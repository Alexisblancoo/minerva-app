create table public.planes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  duracion_unidad text not null check (duracion_unidad in ('dias', 'meses')),
  duracion_cantidad integer not null check (duracion_cantidad between 1 and 366),
  precio_bs numeric(10, 2) not null check (precio_bs >= 0),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, nombre),
  unique (id, tenant_id)
);

create table public.socios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  nombre_completo text not null check (char_length(nombre_completo) between 1 and 120),
  telefono_whatsapp text not null check (telefono_whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  documento text check (documento is null or char_length(documento) between 1 and 20),
  estado text not null default 'activo' check (estado in ('activo', 'inactivo')),
  fecha_vencimiento_actual date,
  created_at timestamptz not null default now(),
  unique (id, tenant_id)
);

create unique index socios_tenant_documento_uidx on public.socios (tenant_id, documento) where documento is not null;
create index socios_tenant_nombre_idx on public.socios (tenant_id, nombre_completo);
create index socios_tenant_vencimiento_idx on public.socios (tenant_id, fecha_vencimiento_actual);

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  socio_id uuid not null,
  plan_id uuid not null,
  registrado_por uuid not null references auth.users(id),
  monto_bs numeric(10, 2) not null check (monto_bs >= 0),
  metodo text not null check (metodo in ('efectivo', 'qr', 'transferencia', 'otro')),
  fecha_inicio date not null,
  fecha_vencimiento date not null check (fecha_vencimiento > fecha_inicio),
  paid_at timestamptz not null default now(),
  foreign key (socio_id, tenant_id) references public.socios(id, tenant_id),
  foreign key (plan_id, tenant_id) references public.planes(id, tenant_id)
);

create index pagos_tenant_paid_at_idx on public.pagos (tenant_id, paid_at desc);
create index pagos_socio_paid_at_idx on public.pagos (socio_id, paid_at desc);

alter table public.planes enable row level security;
alter table public.socios enable row level security;
alter table public.pagos enable row level security;

revoke all on public.planes, public.socios, public.pagos from anon, authenticated;
revoke truncate, references, trigger on public.planes, public.socios, public.pagos from authenticated;
grant select on public.planes, public.socios, public.pagos to authenticated;
grant insert (tenant_id, nombre, duracion_unidad, duracion_cantidad, precio_bs) on public.planes to authenticated;
grant update (nombre, duracion_unidad, duracion_cantidad, precio_bs, activo) on public.planes to authenticated;
grant insert (tenant_id, nombre_completo, telefono_whatsapp, documento) on public.socios to authenticated;
grant update (nombre_completo, telefono_whatsapp, documento, estado) on public.socios to authenticated;

create policy planes_select_member on public.planes
  for select to authenticated using (tenant_id in (select private.tenant_ids_del_usuario()));
create policy planes_insert_owner on public.planes
  for insert to authenticated with check (private.rol_en_tenant(tenant_id) = 'dueno');
create policy planes_update_owner on public.planes
  for update to authenticated using (private.rol_en_tenant(tenant_id) = 'dueno')
  with check (private.rol_en_tenant(tenant_id) = 'dueno');

create policy socios_select_member on public.socios
  for select to authenticated using (tenant_id in (select private.tenant_ids_del_usuario()));
create policy socios_insert_member on public.socios
  for insert to authenticated with check (private.rol_en_tenant(tenant_id) is not null);
create policy socios_update_member on public.socios
  for update to authenticated using (private.rol_en_tenant(tenant_id) is not null)
  with check (private.rol_en_tenant(tenant_id) is not null);

create policy pagos_select_member on public.pagos
  for select to authenticated using (tenant_id in (select private.tenant_ids_del_usuario()));

create function public.hoy_la_paz(p_ahora timestamptz default now())
returns date language sql stable set search_path = ''
as $$ select (p_ahora at time zone 'America/La_Paz')::date $$;

create function public.calcular_periodo(p_hoy date, p_vencimiento_actual date, p_unidad text, p_cantidad integer)
returns table (fecha_inicio date, fecha_vencimiento date)
language plpgsql immutable set search_path = ''
as $$
begin
  if p_unidad not in ('dias', 'meses') or p_cantidad is null or p_cantidad <= 0 then
    raise exception 'duracion_no_valida' using errcode = 'P0001';
  end if;
  fecha_inicio := case when p_vencimiento_actual is not null and p_hoy <= p_vencimiento_actual
    then p_vencimiento_actual else p_hoy end;
  if p_unidad = 'dias' then
    fecha_vencimiento := fecha_inicio + p_cantidad;
  else
    fecha_vencimiento := (fecha_inicio + make_interval(months => p_cantidad))::date;
  end if;
  return next;
end;
$$;

create function public.registrar_pago(p_socio_id uuid, p_plan_id uuid, p_metodo text, p_monto_bs numeric default null)
returns public.pagos
language plpgsql security definer set search_path = ''
as $$
declare
  v_socio public.socios%rowtype;
  v_plan public.planes%rowtype;
  v_periodo record;
  v_pago public.pagos%rowtype;
begin
  select s.* into v_socio from public.socios as s where s.id = p_socio_id for update;
  if not found or private.rol_en_tenant(v_socio.tenant_id) is null then
    raise exception 'socio_no_encontrado' using errcode = 'P0001';
  end if;
  select p.* into v_plan from public.planes as p
    where p.id = p_plan_id and p.tenant_id = v_socio.tenant_id and p.activo;
  if not found then raise exception 'plan_no_valido' using errcode = 'P0001'; end if;
  if p_metodo not in ('efectivo', 'qr', 'transferencia', 'otro') then
    raise exception 'metodo_no_valido' using errcode = 'P0001';
  end if;
  if p_monto_bs < 0 then raise exception 'monto_no_valido' using errcode = 'P0001'; end if;
  select * into v_periodo from public.calcular_periodo(
    public.hoy_la_paz(), v_socio.fecha_vencimiento_actual, v_plan.duracion_unidad, v_plan.duracion_cantidad
  );
  insert into public.pagos (tenant_id, socio_id, plan_id, registrado_por, monto_bs, metodo, fecha_inicio, fecha_vencimiento)
    values (v_socio.tenant_id, v_socio.id, v_plan.id, auth.uid(), coalesce(p_monto_bs, v_plan.precio_bs),
      p_metodo, v_periodo.fecha_inicio, v_periodo.fecha_vencimiento)
    returning * into v_pago;
  update public.socios set fecha_vencimiento_actual = v_periodo.fecha_vencimiento, estado = 'activo'
    where id = v_socio.id;
  return v_pago;
end;
$$;

revoke all on function public.hoy_la_paz(timestamptz), public.calcular_periodo(date, date, text, integer),
  public.registrar_pago(uuid, uuid, text, numeric) from public, anon;
grant execute on function public.hoy_la_paz(timestamptz), public.calcular_periodo(date, date, text, integer),
  public.registrar_pago(uuid, uuid, text, numeric) to authenticated;
