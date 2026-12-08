/**
 * Todas las llamadas a la base de datos en un solo sitio.
 * Cada función lanza un error si Supabase devuelve uno; las pantallas
 * lo muestran con mensajeError().
 */
import { supabase } from './supabase'
import type {
  Casa,
  Categoria,
  Estado,
  Limpiadora,
  Producto,
  Propietario,
  Servicio,
  TipoServicio,
} from './types'

type Respuesta<T> = PromiseLike<{ data: T | null; error: unknown }>

async function ejecutar<T>(consulta: Respuesta<T>): Promise<T> {
  const { data, error } = await consulta
  if (error) throw error
  return data as T
}

type Tabla = 'propietarios' | 'casas' | 'limpiadoras' | 'tipos_servicio' | 'servicios' | 'productos'

/** Crea (sin id) o actualiza (con id) una fila y la devuelve. */
async function guardar<T>(tabla: Tabla, valores: Record<string, unknown>, id?: string): Promise<T> {
  if (id) {
    return ejecutar<T>(supabase.from(tabla).update(valores).eq('id', id).select().single())
  }
  return ejecutar<T>(supabase.from(tabla).insert(valores).select().single())
}

async function borrar(tabla: Tabla, id: string): Promise<void> {
  await ejecutar(supabase.from(tabla).delete().eq('id', id))
}

// ---------------------------------------------------------------- Propietarios
export const propietariosApi = {
  listar: () =>
    ejecutar<Propietario[]>(supabase.from('propietarios').select('*').order('nombre')),
  obtener: (id: string) =>
    ejecutar<Propietario>(supabase.from('propietarios').select('*').eq('id', id).single()),
  guardar: (valores: Omit<Propietario, 'id'>, id?: string) =>
    guardar<Propietario>('propietarios', valores, id),
  borrar: (id: string) => borrar('propietarios', id),
}

// ---------------------------------------------------------------- Casas
const SELECT_CASA = '*, propietario:propietarios(id, nombre)'

export const casasApi = {
  listar: () => ejecutar<Casa[]>(supabase.from('casas').select(SELECT_CASA).order('nombre')),
  obtener: (id: string) =>
    ejecutar<Casa>(supabase.from('casas').select(SELECT_CASA).eq('id', id).single()),
  guardar: (valores: Omit<Casa, 'id' | 'propietario'>, id?: string) =>
    guardar<Casa>('casas', valores, id),
  borrar: (id: string) => borrar('casas', id),
}

// ---------------------------------------------------------------- Limpiadoras
export const limpiadorasApi = {
  listar: () =>
    ejecutar<Limpiadora[]>(supabase.from('limpiadoras').select('*').order('nombre')),
  obtener: (id: string) =>
    ejecutar<Limpiadora>(supabase.from('limpiadoras').select('*').eq('id', id).single()),
  guardar: (valores: Omit<Limpiadora, 'id'>, id?: string) =>
    guardar<Limpiadora>('limpiadoras', valores, id),
  borrar: (id: string) => borrar('limpiadoras', id),
}

// ---------------------------------------------------------------- Tipos de servicio
export const tiposApi = {
  listar: () =>
    ejecutar<TipoServicio[]>(
      supabase.from('tipos_servicio').select('*').order('categoria').order('nombre'),
    ),
  obtener: (id: string) =>
    ejecutar<TipoServicio>(supabase.from('tipos_servicio').select('*').eq('id', id).single()),
  guardar: (valores: Omit<TipoServicio, 'id'>, id?: string) =>
    guardar<TipoServicio>('tipos_servicio', valores, id),
  borrar: (id: string) => borrar('tipos_servicio', id),
}

// ---------------------------------------------------------------- Servicios
const SELECT_SERVICIO =
  '*, casa:casas(id, nombre, propietario:propietarios(id, nombre)), limpiadora:limpiadoras(id, nombre), tipo:tipos_servicio(id, nombre)'

export interface FiltroServicios {
  desde?: string
  hasta?: string
  categoria?: Categoria | ''
  estado?: Estado | ''
  casaId?: string
  limpiadoraId?: string
}

export type ServicioEditable = Omit<
  Servicio,
  'id' | 'importe_empresa' | 'importe_tercero' | 'casa' | 'limpiadora' | 'tipo'
>

/** Normaliza números que llegan como texto desde Postgres (numeric). */
function normalizarServicio(s: Servicio): Servicio {
  return {
    ...s,
    precio: Number(s.precio),
    porcentaje_empresa: Number(s.porcentaje_empresa),
    importe_empresa: Number(s.importe_empresa),
    importe_tercero: Number(s.importe_tercero),
  }
}

export const serviciosApi = {
  listar: async (f: FiltroServicios = {}) => {
    let q = supabase.from('servicios').select(SELECT_SERVICIO)
    if (f.desde) q = q.gte('fecha_inicio', f.desde)
    if (f.hasta) q = q.lte('fecha_inicio', f.hasta)
    if (f.categoria) q = q.eq('categoria', f.categoria)
    if (f.estado) q = q.eq('estado', f.estado)
    if (f.casaId) q = q.eq('casa_id', f.casaId)
    if (f.limpiadoraId) q = q.eq('limpiadora_id', f.limpiadoraId)
    const filas = await ejecutar<Servicio[]>(
      q.order('fecha_inicio', { ascending: true }).order('creado_en', { ascending: true }),
    )
    return filas.map(normalizarServicio)
  },

  /** Servicios no cancelados con algo pendiente: cobro o pago a tercero. */
  pendientes: async () => {
    const filas = await ejecutar<Servicio[]>(
      supabase
        .from('servicios')
        .select(SELECT_SERVICIO)
        .neq('estado', 'cancelado')
        .or('cobrado.eq.false,pagado_tercero.eq.false')
        .order('fecha_inicio'),
    )
    return filas.map(normalizarServicio)
  },

  obtener: async (id: string) =>
    normalizarServicio(
      await ejecutar<Servicio>(
        supabase.from('servicios').select(SELECT_SERVICIO).eq('id', id).single(),
      ),
    ),

  guardar: (valores: ServicioEditable, id?: string) =>
    guardar<Servicio>('servicios', valores as unknown as Record<string, unknown>, id),

  /** Actualiza los mismos campos en varios servicios a la vez. */
  actualizarVarios: (ids: string[], campos: Partial<ServicioEditable>) =>
    ejecutar(supabase.from('servicios').update(campos).in('id', ids)),

  borrar: (id: string) => borrar('servicios', id),
}

// ---------------------------------------------------------------- Inventario
export type ProductoEditable = Omit<Producto, 'id' | 'stock_estimado' | 'por_reponer'>

function normalizarProducto(p: Producto): Producto {
  const n = (v: number | null) => (v === null ? null : Number(v))
  return {
    ...p,
    cantidad: Number(p.cantidad),
    porcentaje_restante: n(p.porcentaje_restante),
    stock_minimo: n(p.stock_minimo),
    coste_unitario: n(p.coste_unitario),
    stock_estimado: Number(p.stock_estimado),
  }
}

export const productosApi = {
  listar: async () =>
    (await ejecutar<Producto[]>(supabase.from('productos').select('*').order('nombre'))).map(
      normalizarProducto,
    ),
  obtener: async (id: string) =>
    normalizarProducto(
      await ejecutar<Producto>(supabase.from('productos').select('*').eq('id', id).single()),
    ),
  guardar: (valores: ProductoEditable, id?: string) =>
    guardar<Producto>('productos', valores as unknown as Record<string, unknown>, id),
  /** Cambio rápido (cantidad o %) desde la lista. Devuelve el producto actualizado. */
  actualizarStock: async (
    id: string,
    campos: Partial<Pick<Producto, 'cantidad' | 'porcentaje_restante'>>,
  ) =>
    normalizarProducto(
      await ejecutar<Producto>(
        supabase.from('productos').update(campos).eq('id', id).select().single(),
      ),
    ),
  borrar: (id: string) => borrar('productos', id),
}

// ---------------------------------------------------------------- Auth
export async function hayAdministrador(): Promise<boolean> {
  return ejecutar<boolean>(supabase.rpc('hay_administrador'))
}
