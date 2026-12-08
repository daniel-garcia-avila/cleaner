export type Categoria = 'limpieza' | 'alquiler'
export type Estado = 'programado' | 'realizado' | 'cancelado'

export interface Propietario {
  id: string
  nombre: string
  telefono: string | null
  email: string | null
  notas: string | null
}

export interface Casa {
  id: string
  propietario_id: string | null
  nombre: string
  direccion: string
  ciudad: string | null
  habitaciones: number | null
  banos: number | null
  metros: number | null
  notas: string | null
  activa: boolean
  propietario?: { id: string; nombre: string } | null
}

export interface Limpiadora {
  id: string
  nombre: string
  telefono: string | null
  email: string | null
  /** % del precio que se lleva la limpiadora */
  porcentaje_defecto: number
  activa: boolean
  notas: string | null
}

export interface TipoServicio {
  id: string
  nombre: string
  categoria: Categoria
  precio_defecto: number | null
  porcentaje_empresa_defecto: number | null
  activo: boolean
}

export type CategoriaProducto = 'limpieza' | 'material' | 'consumible' | 'otro'

export interface Producto {
  id: string
  nombre: string
  categoria: CategoriaProducto
  unidad: string
  /** Envases o unidades llenas en reserva */
  cantidad: number
  /** Lo que queda del envase abierto (0-100). null = no se controla */
  porcentaje_restante: number | null
  stock_minimo: number | null
  ubicacion: string | null
  coste_unitario: number | null
  proveedor: string | null
  notas: string | null
  activo: boolean
  /** Calculado: cantidad + % / 100 */
  stock_estimado: number
  /** Calculado: stock_estimado <= stock_minimo */
  por_reponer: boolean
}

export interface Servicio {
  id: string
  casa_id: string
  tipo_servicio_id: string | null
  categoria: Categoria
  fecha_inicio: string
  fecha_fin: string | null
  limpiadora_id: string | null
  precio: number
  porcentaje_empresa: number
  /** Calculado por la base de datos */
  importe_empresa: number
  /** Parte de la limpiadora (limpieza) o del propietario (alquiler). Calculado. */
  importe_tercero: number
  estado: Estado
  cobrado: boolean
  fecha_cobro: string | null
  pagado_tercero: boolean
  fecha_pago_tercero: string | null
  notas: string | null
  casa?: {
    id: string
    nombre: string
    propietario?: { id: string; nombre: string } | null
  } | null
  limpiadora?: { id: string; nombre: string } | null
  tipo?: { id: string; nombre: string } | null
}
