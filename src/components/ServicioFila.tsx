import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { BedDouble, ChevronRight, SprayCan } from 'lucide-react'
import type { Estado, Servicio } from '../lib/types'
import { euros, fecha, fechaCorta } from '../lib/format'
import { Etiqueta } from './ui'

export const textoEstado: Record<Estado, string> = {
  programado: 'Programado',
  realizado: 'Realizado',
  cancelado: 'Cancelado',
}

export function EtiquetaEstado({ estado }: { estado: Estado }) {
  const color = estado === 'realizado' ? 'verde' : estado === 'cancelado' ? 'rojo' : 'azul'
  return <Etiqueta color={color}>{textoEstado[estado]}</Etiqueta>
}

export function IconoCategoria({ servicio }: { servicio: Pick<Servicio, 'categoria'> }) {
  return servicio.categoria === 'limpieza' ? (
    <div className="rounded-lg bg-marca-50 p-2 text-marca-700" title="Limpieza">
      <SprayCan className="size-5" aria-label="Limpieza" />
    </div>
  ) : (
    <div className="rounded-lg bg-violet-50 p-2 text-violet-700" title="Alquiler">
      <BedDouble className="size-5" aria-label="Alquiler" />
    </div>
  )
}

/**
 * Fila de un servicio en cualquier lista.
 * Si se pasa `accion` (p. ej. un botón), se muestra a la derecha en lugar del importe.
 */
export function ServicioFila({
  s,
  ocultarCasa = false,
  accion,
}: {
  s: Servicio
  ocultarCasa?: boolean
  accion?: ReactNode
}) {
  const fechas =
    s.categoria === 'alquiler' && s.fecha_fin
      ? `${fechaCorta(s.fecha_inicio)} → ${fecha(s.fecha_fin)}`
      : fecha(s.fecha_inicio)

  if (accion) {
    return (
      <div className="flex items-center gap-3 px-4 py-3.5">
        <Link to={`/servicios/${s.id}`} className="min-w-0 flex-1 hover:underline">
          <p className="truncate font-medium">{s.casa?.nombre ?? 'Casa borrada'}</p>
          <p className="truncate text-sm text-stone-500">
            {fechas} · {euros(s.precio)}
            {s.limpiadora && ` · ${s.limpiadora.nombre}`}
          </p>
        </Link>
        {accion}
      </div>
    )
  }

  return (
    <Link
      to={`/servicios/${s.id}`}
      className={`flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 ${s.estado === 'cancelado' ? 'opacity-60' : ''}`}
    >
      <IconoCategoria servicio={s} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate font-medium">
            {ocultarCasa ? (s.tipo?.nombre ?? (s.categoria === 'limpieza' ? 'Limpieza' : 'Alquiler')) : (s.casa?.nombre ?? 'Casa borrada')}
          </p>
          <EtiquetaEstado estado={s.estado} />
        </div>
        <p className="mt-0.5 truncate text-sm text-stone-500">
          {fechas}
          {!ocultarCasa && s.tipo && ` · ${s.tipo.nombre}`}
          {s.limpiadora && ` · ${s.limpiadora.nombre}`}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-semibold tabular-nums">{euros(s.precio)}</p>
        <p className="text-xs text-marca-700 tabular-nums">+{euros(s.importe_empresa)}</p>
      </div>
      <ChevronRight className="hidden size-5 shrink-0 text-stone-400 sm:block" />
    </Link>
  )
}
