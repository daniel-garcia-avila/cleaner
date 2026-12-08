import { useSearchParams } from 'react-router'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { serviciosApi } from '../../lib/api'
import { euros, fechaCorta, mesActual, moverMes, nombreMes, rangoMes } from '../../lib/format'
import type { Categoria, Estado, Servicio } from '../../lib/types'
import { useData } from '../../lib/useData'
import { BotonEnlace, Cabecera, Cargando, MensajeError, Select, Tarjeta, Vacio } from '../../components/ui'
import { ServicioFila } from '../../components/ServicioFila'

function agruparPorDia(servicios: Servicio[]) {
  const grupos = new Map<string, Servicio[]>()
  for (const s of servicios) {
    const lista = grupos.get(s.fecha_inicio) ?? []
    lista.push(s)
    grupos.set(s.fecha_inicio, lista)
  }
  return [...grupos.entries()]
}

export function ServiciosPage() {
  const [params, setParams] = useSearchParams()
  const mes = /^\d{4}-\d{2}$/.test(params.get('mes') ?? '') ? params.get('mes')! : mesActual()
  const categoria = (params.get('categoria') ?? '') as Categoria | ''
  const estado = (params.get('estado') ?? '') as Estado | ''

  const cambiarParam = (clave: string, valor: string) => {
    const nuevos = new URLSearchParams(params)
    if (valor) nuevos.set(clave, valor)
    else nuevos.delete(clave)
    setParams(nuevos, { replace: true })
  }

  const { desde, hasta } = rangoMes(mes)
  const { data, error, loading, recargar } = useData(
    () => serviciosApi.listar({ desde, hasta, categoria, estado }),
    [mes, categoria, estado],
  )

  const validos = (data ?? []).filter((s) => s.estado !== 'cancelado')
  const totalFacturado = validos.reduce((t, s) => t + s.precio, 0)
  const totalEmpresa = validos.reduce((t, s) => t + s.importe_empresa, 0)

  return (
    <>
      <Cabecera
        titulo="Servicios"
        subtitulo="Limpiezas y alquileres"
        accion={
          <BotonEnlace to="/servicios/nuevo" icono={<Plus className="size-5" />}>
            Nuevo servicio
          </BotonEnlace>
        }
      />

      {/* Selector de mes */}
      <div className="mb-3 flex items-center justify-between rounded-xl border border-stone-200 bg-superficie p-1.5">
        <button onClick={() => cambiarParam('mes', moverMes(mes, -1))} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Mes anterior">
          <ChevronLeft className="size-5" />
        </button>
        <div className="text-center">
          <p className="font-semibold">{nombreMes(mes)}</p>
          {mes !== mesActual() && (
            <button onClick={() => cambiarParam('mes', '')} className="text-xs font-medium text-marca-700">
              Volver a este mes
            </button>
          )}
        </div>
        <button onClick={() => cambiarParam('mes', moverMes(mes, 1))} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Mes siguiente">
          <ChevronRight className="size-5" />
        </button>
      </div>

      {/* Filtros */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        <Select aria-label="Filtrar por categoría" value={categoria} onChange={(e) => cambiarParam('categoria', e.target.value)}>
          <option value="">Tipo: todos</option>
          <option value="limpieza">Limpiezas</option>
          <option value="alquiler">Alquileres</option>
        </Select>
        <Select aria-label="Filtrar por estado" value={estado} onChange={(e) => cambiarParam('estado', e.target.value)}>
          <option value="">Estado: todos</option>
          <option value="programado">Programados</option>
          <option value="realizado">Realizados</option>
          <option value="cancelado">Cancelados</option>
        </Select>
      </div>

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}

      {data && data.length === 0 && (
        <Vacio
          icono={<CalendarDays className="size-6" />}
          titulo="No hay servicios en este mes"
          texto={categoria || estado ? 'Prueba a quitar los filtros.' : 'Programa una limpieza o registra un alquiler.'}
          accion={<BotonEnlace to="/servicios/nuevo" icono={<Plus className="size-5" />}>Nuevo servicio</BotonEnlace>}
        />
      )}

      {data && data.length > 0 && (
        <>
          <div className="mb-4 grid grid-cols-3 gap-2 text-center">
            <Tarjeta className="p-3">
              <p className="text-xs text-stone-500">Servicios</p>
              <p className="text-lg font-semibold">{validos.length}</p>
            </Tarjeta>
            <Tarjeta className="p-3">
              <p className="text-xs text-stone-500">Facturado</p>
              <p className="text-lg font-semibold tabular-nums">{euros(totalFacturado)}</p>
            </Tarjeta>
            <Tarjeta className="p-3">
              <p className="text-xs text-stone-500">Beneficio</p>
              <p className="text-lg font-semibold text-marca-700 tabular-nums">{euros(totalEmpresa)}</p>
            </Tarjeta>
          </div>
          <div className="space-y-4">
            {agruparPorDia(data).map(([dia, lista]) => (
              <section key={dia}>
                <h2 className="mb-1.5 px-1 text-sm font-semibold text-stone-500">{fechaCorta(dia)}</h2>
                <Tarjeta className="divide-y divide-stone-100">
                  {lista.map((s) => <ServicioFila key={s.id} s={s} />)}
                </Tarjeta>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}
