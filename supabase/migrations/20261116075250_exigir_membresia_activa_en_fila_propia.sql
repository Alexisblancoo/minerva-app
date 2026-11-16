-- Hallazgo de la revisión adversaria (T05): la rama "fila propia" de la
-- política de lectura de tenant_users no exigía membresía activa. Un usuario
-- desactivado seguía leyendo su propia fila (tenant, rol y que fue dado de
-- baja). Ahora un usuario desactivado no ve ninguna fila.
drop policy tenant_users_select_self_or_owner on public.tenant_users;

create policy tenant_users_select_self_or_owner on public.tenant_users
  for select to authenticated
  using (
    (user_id = (select auth.uid()) and activo)
    or private.rol_en_tenant(tenant_id) = 'dueno'
  );
