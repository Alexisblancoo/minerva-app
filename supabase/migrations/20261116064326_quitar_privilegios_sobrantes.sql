-- TRUNCATE no está sujeto a RLS; revocar estos privilegios evita que authenticated eluda las políticas y evita concederlos en tablas futuras.
revoke truncate, references, trigger on public.tenants, public.tenant_users from authenticated;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from anon, authenticated;
