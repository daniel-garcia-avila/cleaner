import { useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, Building2, CalendarCheck, CheckCircle2, Circle, Plus, Users } from 'lucide-react'
import { casasApi, limpiadorasApi, productosApi, serviciosApi } from '../lib/api'
import { mensajeError } from '../lib/errores'
import { capitalizar, euros, fecha, hoyISO, mesActual, rangoMes, sumarDias } from '../lib/format'
import type { Servicio } from '../lib/types'
import { useData } from '../lib/useData'
import { Boton, BotonEnlace, Cargando, MensajeError, Tarjeta } from '../components/ui'
import { ServicioFila } from '../components/ServicioFila'

/** Un servicio programado "debería estar hecho" si ya pasó su fecha (o la salida, en alquileres). */
function yaDeberiaEstarHecho(s: Servicio, hoy: string) {
  const fin = s.categoria === 'alquiler' ? (s.fecha_fin ?? s.fecha_inicio) : s.fecha_inicio
  return fin <= hoy
}

function PrimerosPasos({ casas, limpiadoras }: { casas: number; limpiadoras: number }) {
  const pasos = [
    { hecho: limpiadoras > 0, texto: 'Añade tus limpiadoras y su % habitual', to: '/limpiadoras/nueva', icono: Users },
    { hecho: casas > 0, texto: 'Añade las casas (y sus propietarios)', to: '/casas/nueva', icono: Building2 },
    { hecho: false, texto: 'Pon precios a tus tipos de servicio (opcional)', to: '/tipos', icono: CalendarCheck },
  ]
  return (
    <Tarjeta className="mb-6 p-5">
      <h2 className="font-semibold">Primeros pasos</h2>
      <p className="mb-3 text-sm text-stone-500">Prepara tu catálogo y empieza a programar servicios.</p>
      <ul className="space-y-1">
        {pasos.map((p) => (
          <li key={p.texto}>
            <Link to={p.to} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-stone-50">
              {p.hecho ? <CheckCircle2 className="size-5 text-marca-600" /> : <Circle className="size-5 text-stone-300" />}
              <span className={p.hecho ? 'text-stone-400 line-through' : 'font-medium'}>{p.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

export function InicioPage() {
  const hoy = hoyISO()
  const { desde, hasta } = rangoMes(mesActual())

  const agenda = useData(() => serviciosApi.listar({ hasta: sumarDias(hoy, 7), estado: 'programado' }), [hoy])
  const pendientes = useData(serviciosApi.pendientes)
  const mes = useData(() => serviciosApi.listar({ desde, hasta, estado: 'realizado' }), [desde])
  const casas = useData(casasApi.listar)
  const limpiadoras = useData(limpiadorasApi.listar)
  const productos = useData(productosApi.listar)
  const porReponer = (productos.data ?? []).filter((p) => p.activo && p.por_reponer)

  const [marcando, setMarcando] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const marcarRealizado = async (id: string) => {
    setMarcando(id)
    setErrorAccion(null)
    try {
      await serviciosApi.actualizarVarios([id], { estado: 'realizado' })
      agenda.recargar()
      pendientes.recargar()
      mes.recargar()
    } catch (err) {
      setErrorAccion(mensajeError(err))
    } finally {
      setMarcando(null)
    }
  }

  const realizadosPend = (pendientes.data ?? []).filter((s) => s.estado === 'realizado')
  const debes = realizadosPend.filter((s) => !s.pagado_tercero).reduce((t, s) => t + s.importe_tercero, 0)
  const teDeben = realizadosPend.filter((s) => !s.cobrado).reduce((t, s) => t + s.precio, 0)
  const beneficioMes = (mes.data ?? []).reduce((t, s) => t + s.importe_empresa, 0)

  const porMarcar = (agenda.data ?? []).filter((s) => yaDeberiaEstarHecho(s, hoy))
  const proximos = (agenda.data ?? []).filter((s) => !yaDeberiaEstarHecho(s, hoy))

  const mostrarPrimerosPasos =
    casas.data !== undefined && limpiadoras.data !== undefined && (casas.data.length === 0 || limpiadoras.data.length === 0)

  const saludo = new Date().getHours() < 14 ? 'Buenos días' : new Date().getHours() < 21 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{saludo}</h1>
          <p className="text-stone-500">
            {capitalizar(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}
          </p>
        </div>
        <BotonEnlace to="/servicios/nuevo" icono={<Plus className="size-5" />}>Nuevo servicio</BotonEnlace>
      </div>

      {mostrarPrimerosPasos && (
        <PrimerosPasos casas={casas.data!.length} limpiadoras={limpiadoras.data!.length} />
      )}

      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
        <Link to="/resumen" className="rounded-xl border border-stone-200 bg-superficie p-3 shadow-sm hover:border-marca-200 sm:p-4">
          <p className="text-xs text-stone-500 sm:text-sm">Beneficio del mes</p>
          <p className="text-base font-semibold text-marca-700 tabular-nums sm:text-2xl">{mes.loading ? '…' : euros(beneficioMes)}</p>
        </Link>
        <Link to="/pagos" className="rounded-xl border border-stone-200 bg-superficie p-3 shadow-sm hover:border-marca-200 sm:p-4">
          <p className="text-xs text-stone-500 sm:text-sm">Te deben</p>
          <p className="text-base font-semibold tabular-nums sm:text-2xl">{pendientes.loading ? '…' : euros(teDeben)}</p>
        </Link>
        <Link to="/pagos" className="rounded-xl border border-stone-200 bg-superficie p-3 shadow-sm hover:border-marca-200 sm:p-4">
          <p className="text-xs text-stone-500 sm:text-sm">Debes pagar</p>
          <p className={`text-base font-semibold tabular-nums sm:text-2xl ${debes > 0 ? 'text-amber-700' : ''}`}>{pendientes.loading ? '…' : euros(debes)}</p>
        </Link>
      </div>
      {(pendientes.error || mes.error) && (
        <div className="mb-4">
          <MensajeError mensaje={(pendientes.error || mes.error)!} onReintentar={() => { pendientes.recargar(); mes.recargar() }} />
        </div>
      )}
      {errorAccion && <div className="mb-4"><MensajeError mensaje={errorAccion} /></div>}

      {porReponer.length > 0 && (
        <Link to="/inventario" className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 hover:border-amber-700">
          <AlertTriangle className="size-5 shrink-0 text-amber-700" />
          <span className="flex-1">
            <strong>Material por reponer:</strong> {porReponer.slice(0, 3).map((p) => p.nombre).join(', ')}
            {porReponer.length > 3 && ` y ${porReponer.length - 3} más`}
          </span>
        </Link>
      )}

      {agenda.loading && <Cargando />}
      {agenda.error && <MensajeError mensaje={agenda.error} onReintentar={agenda.recargar} />}

      {agenda.data && (
        <div className="space-y-6">
          {porMarcar.length > 0 && (
            <section>
              <h2 className="mb-2 font-semibold">¿Se hicieron? <span className="font-normal text-stone-500">({porMarcar.length})</span></h2>
              <Tarjeta className="divide-y divide-stone-100">
                {porMarcar.map((s) => (
                  <ServicioFila
                    key={s.id}
                    s={s}
                    accion={
                      <Boton pequeno variante="secundario" cargando={marcando === s.id} disabled={marcando !== null} onClick={() => marcarRealizado(s.id)} icono={<CheckCircle2 className="size-4" />}>
                        Hecho
                      </Boton>
                    }
                  />
                ))}
              </Tarjeta>
            </section>
          )}

          <section>
            <h2 className="mb-2 font-semibold">Próximos 7 días</h2>
            {proximos.length === 0 ? (
              <Tarjeta className="p-6 text-center text-stone-500">
                Nada programado para los próximos días.{' '}
                <Link to="/servicios/nuevo" className="font-medium text-marca-700 underline">Programar un servicio</Link>
              </Tarjeta>
            ) : (
              <Tarjeta className="divide-y divide-stone-100">
                {proximos.map((s) => <ServicioFila key={s.id} s={s} />)}
              </Tarjeta>
            )}
            <p className="mt-2 text-right text-sm text-stone-500">Hoy es {fecha(hoy)}</p>
          </section>
        </div>
      )}
    </>
  )
}
