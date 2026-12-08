-- =====================================================================
-- CLEANER · Esquema inicial
-- Una sola empresa, un solo usuario administrador.
-- Toda la seguridad se basa en Row Level Security: solo el administrador
-- (registrado en public.administradores) puede leer o escribir datos.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Administrador único
-- ---------------------------------------------------------------------
create table public.administradores (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

alter table public.administradores enable row level security;

create policy "admin ve su propia fila"
  on public.administradores for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ¿El usuario actual es el administrador?
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores where user_id = (select auth.uid())
  );
$$;

-- ¿Existe ya un administrador? (la pantalla de login lo usa para
-- decidir si muestra "Crear cuenta". No expone ningún dato.)
create or replace function public.hay_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.administradores);
$$;

revoke all on function public.es_admin() from public;
revoke all on function public.hay_administrador() from public;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.hay_administrador() to anon, authenticated;

-- El primer usuario que se registra se convierte en administrador.
-- Cualquier registro posterior se rechaza: aunque el registro abierto
-- siguiera activo en Supabase, nadie más podría crear una cuenta.
create or replace function public.asignar_primer_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  lock table public.administradores in exclusive mode;
  if exists (select 1 from public.administradores) then
    raise exception 'CLEANER solo admite un usuario. El registro está cerrado.';
  end if;
  insert into public.administradores (user_id) values (new.id);
  return new;
end;
$$;

revoke all on function public.asignar_primer_admin() from public;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.asignar_primer_admin();

-- ---------------------------------------------------------------------
-- Utilidad: actualizado_en automático
-- ---------------------------------------------------------------------
create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.categoria_servicio as enum ('limpieza', 'alquiler');
create type public.estado_servicio   as enum ('programado', 'realizado', 'cancelado');

-- ---------------------------------------------------------------------
-- Propietarios
-- ---------------------------------------------------------------------
create table public.propietarios (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (length(trim(nombre)) between 1 and 120),
  telefono       text check (telefono is null or length(telefono) <= 30),
  email          text check (email is null or length(email) <= 200),
  notas          text check (notas is null or length(notas) <= 2000),
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Casas
-- ---------------------------------------------------------------------
create table public.casas (
  id             uuid primary key default gen_random_uuid(),
  propietario_id uuid references public.propietarios (id) on delete restrict,
  nombre         text not null check (length(trim(nombre)) between 1 and 120),
  direccion      text not null check (length(trim(direccion)) between 1 and 250),
  ciudad         text check (ciudad is null or length(ciudad) <= 120),
  habitaciones   integer check (habitaciones is null or habitaciones between 0 and 50),
  banos          integer check (banos is null or banos between 0 and 50),
  metros         integer check (metros is null or metros between 1 and 10000),
  notas          text check (notas is null or length(notas) <= 2000),
  activa         boolean not null default true,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index casas_propietario_id_idx on public.casas (propietario_id);

-- ---------------------------------------------------------------------
-- Limpiadoras (subcontratadas)
-- porcentaje_defecto = % del precio que se lleva la limpiadora
-- ---------------------------------------------------------------------
create table public.limpiadoras (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null check (length(trim(nombre)) between 1 and 120),
  telefono           text check (telefono is null or length(telefono) <= 30),
  email              text check (email is null or length(email) <= 200),
  porcentaje_defecto numeric(5,2) not null default 50 check (porcentaje_defecto between 0 and 100),
  activa             boolean not null default true,
  notas              text check (notas is null or length(notas) <= 2000),
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tipos de servicio (cuotas)
-- ---------------------------------------------------------------------
create table public.tipos_servicio (
  id                         uuid primary key default gen_random_uuid(),
  nombre                     text not null check (length(trim(nombre)) between 1 and 120),
  categoria                  public.categoria_servicio not null,
  precio_defecto             numeric(10,2) check (precio_defecto is null or precio_defecto >= 0),
  porcentaje_empresa_defecto numeric(5,2) check (porcentaje_empresa_defecto is null or porcentaje_empresa_defecto between 0 and 100),
  activo                     boolean not null default true,
  creado_en                  timestamptz not null default now(),
  actualizado_en             timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Servicios (limpiezas y alquileres)
--
-- Reparto: solo se guarda porcentaje_empresa. El resto (100 - %) es
--   · de la limpiadora, en una limpieza
--   · del propietario, en un alquiler (la empresa cobra comisión)
-- Así el reparto siempre suma 100 % y los importes los calcula la base
-- de datos (sin errores de redondeo en el navegador).
-- ---------------------------------------------------------------------
create table public.servicios (
  id                 uuid primary key default gen_random_uuid(),
  casa_id            uuid not null references public.casas (id) on delete restrict,
  tipo_servicio_id   uuid references public.tipos_servicio (id) on delete set null,
  categoria          public.categoria_servicio not null,
  fecha_inicio       date not null,
  fecha_fin          date,
  limpiadora_id      uuid references public.limpiadoras (id) on delete restrict,
  precio             numeric(10,2) not null check (precio >= 0 and precio < 100000000),
  porcentaje_empresa numeric(5,2) not null check (porcentaje_empresa between 0 and 100),
  importe_empresa    numeric(10,2) generated always as (round(precio * porcentaje_empresa / 100, 2)) stored,
  importe_tercero    numeric(10,2) generated always as (precio - round(precio * porcentaje_empresa / 100, 2)) stored,
  estado             public.estado_servicio not null default 'programado',
  cobrado            boolean not null default false,
  fecha_cobro        date,
  pagado_tercero     boolean not null default false,
  fecha_pago_tercero date,
  notas              text check (notas is null or length(notas) <= 2000),
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),

  constraint fechas_validas       check (fecha_fin is null or fecha_fin >= fecha_inicio),
  constraint limpieza_con_limpiadora check (categoria <> 'limpieza' or limpiadora_id is not null),
  constraint alquiler_sin_limpiadora check (categoria <> 'alquiler' or limpiadora_id is null),
  constraint alquiler_con_fecha_fin  check (categoria <> 'alquiler' or fecha_fin is not null)
);

comment on column public.servicios.importe_tercero is
  'Parte de la limpiadora (limpieza) o del propietario (alquiler).';
comment on column public.servicios.cobrado is
  'La empresa ya ha recibido el dinero del servicio.';
comment on column public.servicios.pagado_tercero is
  'La empresa ya ha pagado su parte a la limpiadora o al propietario.';

create index servicios_fecha_inicio_idx     on public.servicios (fecha_inicio);
create index servicios_casa_id_idx          on public.servicios (casa_id);
create index servicios_limpiadora_id_idx    on public.servicios (limpiadora_id);
create index servicios_tipo_servicio_id_idx on public.servicios (tipo_servicio_id);

-- ---------------------------------------------------------------------
-- Triggers actualizado_en
-- ---------------------------------------------------------------------
create trigger propietarios_actualizado before update on public.propietarios
  for each row execute function public.tocar_actualizado_en();
create trigger casas_actualizado before update on public.casas
  for each row execute function public.tocar_actualizado_en();
create trigger limpiadoras_actualizado before update on public.limpiadoras
  for each row execute function public.tocar_actualizado_en();
create trigger tipos_servicio_actualizado before update on public.tipos_servicio
  for each row execute function public.tocar_actualizado_en();
create trigger servicios_actualizado before update on public.servicios
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------
-- Row Level Security: solo el administrador
-- ---------------------------------------------------------------------
alter table public.propietarios   enable row level security;
alter table public.casas          enable row level security;
alter table public.limpiadoras    enable row level security;
alter table public.tipos_servicio enable row level security;
alter table public.servicios      enable row level security;

create policy "solo admin" on public.propietarios   for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "solo admin" on public.casas          for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "solo admin" on public.limpiadoras    for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "solo admin" on public.tipos_servicio for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "solo admin" on public.servicios      for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

-- Los visitantes sin sesión no tienen ningún permiso sobre las tablas.
revoke all on public.propietarios, public.casas, public.limpiadoras,
              public.tipos_servicio, public.servicios, public.administradores
  from anon;
