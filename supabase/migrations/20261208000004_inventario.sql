-- =====================================================================
-- Inventario de material y productos de limpieza
--
-- Modelo sencillo:
--   cantidad            = envases/unidades LLENAS en reserva
--   porcentaje_restante = cuánto queda del envase ABIERTO (null = no se controla)
--   stock estimado      = cantidad + porcentaje_restante / 100
--   por_reponer         = stock estimado <= stock_minimo
-- =====================================================================
create type public.categoria_producto as enum ('limpieza', 'material', 'consumible', 'otro');

create table public.productos (
  id                  uuid primary key default gen_random_uuid(),
  nombre              text not null check (length(trim(nombre)) between 1 and 120),
  categoria           public.categoria_producto not null default 'limpieza',
  unidad              text not null default 'ud' check (length(trim(unidad)) between 1 and 20),
  cantidad            numeric(10,2) not null default 0 check (cantidad >= 0 and cantidad < 1000000),
  porcentaje_restante numeric(5,2) check (porcentaje_restante is null or porcentaje_restante between 0 and 100),
  stock_minimo        numeric(10,2) check (stock_minimo is null or (stock_minimo >= 0 and stock_minimo < 1000000)),
  ubicacion           text check (ubicacion is null or length(ubicacion) <= 120),
  coste_unitario      numeric(10,2) check (coste_unitario is null or (coste_unitario >= 0 and coste_unitario < 1000000)),
  proveedor           text check (proveedor is null or length(proveedor) <= 120),
  notas               text check (notas is null or length(notas) <= 2000),
  activo              boolean not null default true,
  creado_en           timestamptz not null default now(),
  actualizado_en      timestamptz not null default now(),

  stock_estimado numeric(10,2) generated always as
    (cantidad + coalesce(porcentaje_restante, 0) / 100) stored,
  por_reponer boolean generated always as
    (stock_minimo is not null and cantidad + coalesce(porcentaje_restante, 0) / 100 <= stock_minimo) stored
);

comment on column public.productos.cantidad is 'Envases o unidades llenas en reserva.';
comment on column public.productos.porcentaje_restante is 'Lo que queda del envase abierto (0-100). Null si no se controla.';

create trigger productos_actualizado before update on public.productos
  for each row execute function public.tocar_actualizado_en();

alter table public.productos enable row level security;

create policy "solo admin" on public.productos for all to authenticated
  using ((select privado.es_admin())) with check ((select privado.es_admin()));

revoke all on public.productos from anon;
