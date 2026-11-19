create extension if not exists unaccent with schema extensions;

create or replace function private.sin_acentos(p_texto text)
returns text
language sql immutable parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, p_texto))
$$;

grant execute on function private.sin_acentos(text) to authenticated;

alter table public.socios
  add column nombre_busqueda text generated always as (private.sin_acentos(nombre_completo)) stored;

create index socios_tenant_nombre_busqueda_idx on public.socios (tenant_id, nombre_busqueda);

alter table public.socios add column plan_actual_id uuid;

alter table public.socios
  add constraint socios_plan_actual_tenant_fkey
  foreign key (plan_actual_id, tenant_id) references public.planes(id, tenant_id);

with ultimo_pago as (
  select distinct on (p.socio_id) p.socio_id, p.plan_id
  from public.pagos as p
  order by p.socio_id, p.paid_at desc
)
update public.socios as s
set plan_actual_id = u.plan_id
from ultimo_pago as u
where u.socio_id = s.id;

create or replace function public.registrar_pago(p_socio_id uuid, p_plan_id uuid, p_metodo text, p_monto_bs numeric default null)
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
  if p_metodo is null or p_metodo not in ('efectivo', 'qr', 'transferencia', 'otro') then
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
  update public.socios set fecha_vencimiento_actual = v_periodo.fecha_vencimiento, estado = 'activo', plan_actual_id = v_plan.id
    where id = v_socio.id;
  return v_pago;
end;
$$;

revoke all on function public.registrar_pago(uuid, uuid, text, numeric) from public, anon;
grant execute on function public.registrar_pago(uuid, uuid, text, numeric) to authenticated;

create or replace function public.resumen_panel(p_tenant_id uuid, p_hoy date default null)
returns table (
  hoy date,
  ingresos_mes_bs numeric,
  pagos_mes integer,
  ingresos_mes_anterior_bs numeric,
  socios_activos integer,
  vencidos integer,
  vencen_semana integer
)
language plpgsql stable security invoker
set search_path = ''
as $$
declare
  v_hoy date;
  v_inicio_mes date;
  v_inicio_mes_anterior date;
begin
  if private.rol_en_tenant(p_tenant_id) is distinct from 'dueno' then
    raise exception 'permiso' using errcode = 'P0001';
  end if;
  v_hoy := coalesce(p_hoy, public.hoy_la_paz());
  v_inicio_mes := date_trunc('month', v_hoy)::date;
  v_inicio_mes_anterior := (v_inicio_mes - interval '1 month')::date;
  return query
  select v_hoy,
    coalesce(sum(p.monto_bs) filter (where (p.paid_at at time zone 'America/La_Paz')::date between v_inicio_mes and v_hoy), 0),
    count(*) filter (where (p.paid_at at time zone 'America/La_Paz')::date between v_inicio_mes and v_hoy)::integer,
    coalesce(sum(p.monto_bs) filter (where (p.paid_at at time zone 'America/La_Paz')::date >= v_inicio_mes_anterior and (p.paid_at at time zone 'America/La_Paz')::date < v_inicio_mes), 0),
    (select count(*)::integer from public.socios as s where s.tenant_id = p_tenant_id and s.estado = 'activo'),
    (select count(*)::integer from public.socios as s where s.tenant_id = p_tenant_id and s.estado = 'activo' and s.fecha_vencimiento_actual < v_hoy),
    (select count(*)::integer from public.socios as s where s.tenant_id = p_tenant_id and s.estado = 'activo' and s.fecha_vencimiento_actual between v_hoy and v_hoy + 7)
  from public.pagos as p
  where p.tenant_id = p_tenant_id;
end;
$$;

revoke all on function public.resumen_panel(uuid, date) from public, anon;
grant execute on function public.resumen_panel(uuid, date) to authenticated;
