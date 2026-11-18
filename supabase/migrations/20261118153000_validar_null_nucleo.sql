create or replace function public.calcular_periodo(p_hoy date, p_vencimiento_actual date, p_unidad text, p_cantidad integer)
returns table (fecha_inicio date, fecha_vencimiento date)
language plpgsql immutable set search_path = ''
as $$
begin
  if p_unidad is null or p_unidad not in ('dias', 'meses') or p_cantidad is null or p_cantidad <= 0 then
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
  update public.socios set fecha_vencimiento_actual = v_periodo.fecha_vencimiento, estado = 'activo'
    where id = v_socio.id;
  return v_pago;
end;
$$;
