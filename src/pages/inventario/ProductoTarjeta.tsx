import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { MapPin, Minus, PackageOpen, Pencil, Plus } from 'lucide-react'
import { productosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import type { Producto } from '../../lib/types'
import { Etiqueta, Tarjeta } from '../../components/ui'
import { cantidadTexto, colorNivel } from './inventarioComun'

interface Props {
  producto: Producto
  onActualizado: (p: Producto) => void
  onError: (mensaje: string) => void
}

/**
 * Tarjeta de un producto con acciones rápidas:
 * barra para ajustar el % del envase abierto, −1 / +1 y "Abrir nuevo".
 * Los cambios se guardan al momento (el % espera a que sueltes la barra).
 */
export function ProductoTarjeta({ producto: p, onActualizado, onError }: Props) {
  const [ocupado, setOcupado] = useState(false)
  const [pct, setPct] = useState(p.porcentaje_restante ?? 0)
  const pctGuardado = useRef(p.porcentaje_restante)

  // Si el producto cambia desde fuera (recarga), sincroniza la barra.
  useEffect(() => {
    setPct(p.porcentaje_restante ?? 0)
    pctGuardado.current = p.porcentaje_restante
  }, [p.porcentaje_restante])

  const guardar = async (campos: Partial<Pick<Producto, 'cantidad' | 'porcentaje_restante'>>) => {
    setOcupado(true)
    try {
      const actualizado = await productosApi.actualizarStock(p.id, campos)
      onActualizado(actualizado)
    } catch (err) {
      onError(mensajeError(err))
      setPct(pctGuardado.current ?? 0) // deshace el cambio visual
    } finally {
      setOcupado(false)
    }
  }

  // Guarda el % 500 ms después del último movimiento de la barra.
  useEffect(() => {
    if (p.porcentaje_restante === null || pct === pctGuardado.current) return
    const t = setTimeout(() => {
      pctGuardado.current = pct
      guardar({ porcentaje_restante: pct })
    }, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pct])

  const controlaPct = p.porcentaje_restante !== null

  return (
    <Tarjeta className={`flex flex-col gap-3 p-4 ${p.activo ? '' : 'opacity-60'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{p.nombre}</p>
            {p.por_reponer && <Etiqueta color="rojo">Reponer</Etiqueta>}
            {!p.activo && <Etiqueta>Inactivo</Etiqueta>}
          </div>
          <p className="mt-0.5 text-sm text-stone-500">
            <strong className="font-semibold text-stone-800 tabular-nums">{cantidadTexto(p.cantidad)}</strong> {p.unidad} en reserva
            {p.stock_minimo !== null && <> · mínimo {cantidadTexto(p.stock_minimo)}</>}
          </p>
          {p.ubicacion && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-stone-500">
              <MapPin className="size-3.5" /> {p.ubicacion}
            </p>
          )}
        </div>
        <Link to={`/inventario/${p.id}`} className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label={`Editar ${p.nombre}`}>
          <Pencil className="size-4" />
        </Link>
      </div>

      {controlaPct && (
        <div>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-stone-600">Envase abierto</span>
            <span className="font-semibold tabular-nums">{pct} %</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={pct}
            onChange={(e) => setPct(Number(e.target.value))}
            aria-label={`Porcentaje que queda de ${p.nombre}`}
            className={`h-6 w-full cursor-pointer ${colorNivel(pct)}`}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={ocupado || p.cantidad <= 0}
          onClick={() => guardar({ cantidad: Math.max(0, p.cantidad - 1) })}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-stone-300 px-3 text-sm font-medium hover:bg-stone-100 disabled:opacity-40"
          aria-label={`Quitar una unidad de ${p.nombre}`}
        >
          <Minus className="size-4" /> 1
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => guardar({ cantidad: p.cantidad + 1 })}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-stone-300 px-3 text-sm font-medium hover:bg-stone-100 disabled:opacity-40"
          aria-label={`Añadir una unidad de ${p.nombre}`}
        >
          <Plus className="size-4" /> 1
        </button>
        {controlaPct && (
          <button
            type="button"
            disabled={ocupado || p.cantidad < 1}
            onClick={() => {
              pctGuardado.current = 100
              setPct(100)
              guardar({ cantidad: p.cantidad - 1, porcentaje_restante: 100 })
            }}
            title={p.cantidad < 1 ? 'No quedan envases llenos en reserva' : 'Gasta un envase de la reserva y pone el abierto al 100 %'}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-marca-50 px-3 text-sm font-medium text-marca-800 hover:bg-marca-100 disabled:opacity-40"
          >
            <PackageOpen className="size-4" /> Abrir nuevo
          </button>
        )}
      </div>
    </Tarjeta>
  )
}
