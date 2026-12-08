import { useSearchParams } from 'react-router'
import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react'
import { serviciosApi } from '../../lib/api'
import { euros, mesActual, moverMes, nombreMes, rangoMes } from '../../lib/format'
import type { Servicio } from '../../lib/types'
import { useData } from '../../lib/useData'
import { Cabecera, Cargando, MensajeError, Tarjeta, Vacio } from '../../components/ui'

interface Fila {
  nombre: string
  servicios: number
  importe: number
  pendiente: number
}

function porClave(servicios: Servicio[], clave: (s: Servicio) => string, nombre: (s: Servicio) => string, importe: (s: Servicio) => number, pendiente: (s: Servicio) => number): Fila[] {
  const mapa = new Map<string, Fila>()
  for (const s of servicios) {
    const k = clave(s)
    const f = mapa.get(k) ?? { nombre: nombre(s), servicios: 0, importe: 0, pendiente: 0 }
    f.servicios += 1
    f.importe += importe(s)
    f.pendiente += pendiente(s)
    mapa.set(k, f)
  }
  return [...mapa.values()].sort((a, b) => b.importe - a.importe)
}

function suma(lista: Servicio[], f: (s: Servicio) => number) {
  return lista.reduce((t, s) => t + f(s), 0)
}

function Dato({ etiqueta, valor, destacado = false }: { etiqueta: string; valor: string; destacado?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-stone-600">{etiqueta}</dt>
      <dd className={`tabular-nums ${destacado ? 'text-lg font-semibold text-marca-700' : 'font-medium'}`}>{valor}</dd>
    </div>
  )
}

function Tabla({ titulo, columnaImporte, filas }: { titulo: string; columnaImporte: string; filas: Fila[] }) {
  if (filas.length === 0) return null
  return (
    <Tarjeta className="overflow-hidden">
      <h2 className="border-b border-stone-100 px-4 py-3 font-semibold">{titulo}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-stone-500">
            <tr>
              <th className="px-4 py-2 font-medium">Nombre</th>
              <th className="px-4 py-2 text-right font-medium">Servicios</th>
              <th className="px-4 py-2 text-right font-medium">{columnaImporte}</th>
              <th className="px-4 py-2 text-right font-medium">Sin pagar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filas.map((f) => (
              <tr key={f.nombre}>
                <td className="px-4 py-2.5 font-medium">{f.nombre}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{f.servicios}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{euros(f.importe)}</td>
                <td className={`px-4 py-2.5 text-right tabular-nums ${f.pendiente > 0 ? 'font-medium text-amber-700' : 'text-stone-400'}`}>{euros(f.pendiente)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Tarjeta>
  )
}

export function ResumenPage() {
  const [params, setParams] = useSearchParams()
  const mes = /^\d{4}-\d{2}$/.test(params.get('mes') ?? '') ? params.get('mes')! : mesActual()
  const { desde, hasta } = rangoMes(mes)
  const { data, error, loading, recargar } = useData(() => serviciosApi.listar({ desde, hasta }), [mes])

  const irA = (m: string) => setParams(m === mesActual() ? {} : { mes: m }, { replace: true })

  const realizados = (data ?? []).filter((s) => s.estado === 'realizado')
  const programados = (data ?? []).filter((s) => s.estado === 'programado')
  const limpiezas = realizados.filter((s) => s.categoria === 'limpieza')
  const alquileres = realizados.filter((s) => s.categoria === 'alquiler')

  const beneficio = suma(realizados, (s) => s.importe_empresa)
  const beneficioPrevisto = suma(programados, (s) => s.importe_empresa)
  const sinCobrar = suma(realizados.filter((s) => !s.cobrado), (s) => s.precio)

  const porLimpiadora = porClave(
    limpiezas,
    (s) => s.limpiadora_id ?? '',
    (s) => s.limpiadora?.nombre ?? '—',
    (s) => s.importe_tercero,
    (s) => (s.pagado_tercero ? 0 : s.importe_tercero),
  )
  const porPropietario = porClave(
    alquileres,
    (s) => s.casa?.propietario?.id ?? 'sin',
    (s) => s.casa?.propietario?.nombre ?? 'Sin propietario',
    (s) => s.importe_tercero,
    (s) => (s.pagado_tercero ? 0 : s.importe_tercero),
  )
  const porCasa = porClave(
    realizados,
    (s) => s.casa_id,
    (s) => s.casa?.nombre ?? '—',
    (s) => s.importe_empresa,
    () => 0,
  )
  const maxCasa = Math.max(1, ...porCasa.map((c) => c.importe))

  return (
    <>
      <Cabecera titulo="Resumen mensual" subtitulo="Cuentan los servicios marcados como realizados" />

      <div className="mb-5 flex items-center justify-between rounded-xl border border-stone-200 bg-white p-1.5">
        <button onClick={() => irA(moverMes(mes, -1))} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Mes anterior">
          <ChevronLeft className="size-5" />
        </button>
        <p className="font-semibold">{nombreMes(mes)}</p>
        <button onClick={() => irA(moverMes(mes, 1))} className="rounded-lg p-2 hover:bg-stone-100" aria-label="Mes siguiente">
          <ChevronRight className="size-5" />
        </button>
      </div>

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}

      {data && realizados.length === 0 && programados.length === 0 && (
        <Vacio icono={<BarChart3 className="size-6" />} titulo="Sin actividad este mes" texto="Cuando marques servicios como realizados, aquí verás cuánto ha ganado la empresa." />
      )}

      {data && (realizados.length > 0 || programados.length > 0) && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-marca-700 p-4 text-white shadow-sm">
              <p className="text-sm text-marca-100">Beneficio de la empresa</p>
              <p className="text-3xl font-semibold tabular-nums">{euros(beneficio)}</p>
              <p className="mt-1 text-sm text-marca-100">{realizados.length} servicio(s) realizados</p>
            </div>
            <Tarjeta className="p-4">
              <p className="text-sm text-stone-500">Previsto (programados)</p>
              <p className="text-2xl font-semibold tabular-nums">{euros(beneficioPrevisto)}</p>
              <p className="mt-1 text-sm text-stone-500">{programados.length} servicio(s) pendientes de hacer</p>
            </Tarjeta>
            <Tarjeta className="p-4">
              <p className="text-sm text-stone-500">Realizado y sin cobrar</p>
              <p className={`text-2xl font-semibold tabular-nums ${sinCobrar > 0 ? 'text-amber-700' : ''}`}>{euros(sinCobrar)}</p>
            </Tarjeta>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Tarjeta className="p-4">
              <h2 className="mb-2 font-semibold">Limpiezas</h2>
              <dl className="divide-y divide-stone-100">
                <Dato etiqueta="Nº de limpiezas" valor={String(limpiezas.length)} />
                <Dato etiqueta="Facturado" valor={euros(suma(limpiezas, (s) => s.precio))} />
                <Dato etiqueta="Para limpiadoras" valor={euros(suma(limpiezas, (s) => s.importe_tercero))} />
                <Dato etiqueta="Beneficio empresa" valor={euros(suma(limpiezas, (s) => s.importe_empresa))} destacado />
              </dl>
            </Tarjeta>
            <Tarjeta className="p-4">
              <h2 className="mb-2 font-semibold">Alquileres</h2>
              <dl className="divide-y divide-stone-100">
                <Dato etiqueta="Nº de alquileres" valor={String(alquileres.length)} />
                <Dato etiqueta="Importe gestionado" valor={euros(suma(alquileres, (s) => s.precio))} />
                <Dato etiqueta="Para propietarios" valor={euros(suma(alquileres, (s) => s.importe_tercero))} />
                <Dato etiqueta="Comisiones empresa" valor={euros(suma(alquileres, (s) => s.importe_empresa))} destacado />
              </dl>
            </Tarjeta>
          </div>

          <Tabla titulo="Por limpiadora" columnaImporte="Le corresponde" filas={porLimpiadora} />
          <Tabla titulo="Por propietario (alquileres)" columnaImporte="Le corresponde" filas={porPropietario} />

          {porCasa.length > 0 && (
            <Tarjeta className="p-4">
              <h2 className="mb-3 font-semibold">Beneficio por casa</h2>
              <ul className="space-y-2.5">
                {porCasa.map((c) => (
                  <li key={c.nombre}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{c.nombre}</span>
                      <span className="tabular-nums text-stone-600">{euros(c.importe)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100">
                      <div className="h-2 rounded-full bg-marca-500" style={{ width: `${(c.importe / maxCasa) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </div>
      )}
    </>
  )
}
