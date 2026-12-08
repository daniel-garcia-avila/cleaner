-- Tipos de servicio de partida. Se pueden editar, desactivar o borrar
-- desde la pantalla "Tipos de servicio". Precios y % se dejan vacíos
-- para que el gestor ponga los suyos.
insert into public.tipos_servicio (nombre, categoria, precio_defecto, porcentaje_empresa_defecto) values
  ('Limpieza estándar',          'limpieza', null, null),
  ('Limpieza a fondo',           'limpieza', null, null),
  ('Limpieza de salida (check-out)', 'limpieza', null, null),
  ('Gestión de alquiler',        'alquiler', null, null);
