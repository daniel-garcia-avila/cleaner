-- Mueve las funciones internas a un esquema que la API REST no expone,
-- para que nadie pueda invocarlas por /rest/v1/rpc/...
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

alter function public.es_admin() set schema privado;
alter function public.asignar_primer_admin() set schema privado;

revoke all on function privado.es_admin() from public, anon, authenticated;
grant execute on function privado.es_admin() to authenticated;
revoke all on function privado.asignar_primer_admin() from public, anon, authenticated;

-- hay_administrador sigue siendo pública a propósito: solo devuelve true/false
revoke all on function public.hay_administrador() from public;
grant execute on function public.hay_administrador() to anon, authenticated;
revoke execute on function public.tocar_actualizado_en() from public, anon, authenticated;
