import { useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2, PartyPopper } from 'lucide-react'
import { serviciosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { euros, fecha, hoyISO } from '../../lib/format'
import type { Servicio } from '../../lib/types'
import { useData } from '../../lib/useData'
import { Boton, Cabecera, Cargando, Etiqueta, MensajeError, Tarjeta, Vacio } from '../../components/ui'
import { IconoCategoria } from '../../components/ServicioFila'

type Pestana = 'cobrar' | 'pagar'

interface Grupo {
  clave: string
  nombre: string
  tipo: 'Limpiadora' | 'Propietario' | 'Cliente'
  servicios: Servicio[]
  total: number
}

function agrupar(servicios: Servicio[], pestana: Pestana): Grupo[] {
  const mapa = new Map<string, Grupo>()
  for (const s of servicios) {
    let clave: string
    let nombre: string
    let tipo: Grupo['tipo']
    if (pestana === 'pagar') {
      if (s.categoria === 'limpieza') {
        clave = `l-${s.limpiadora_id}`
        nombre = s.limpiadora?.nombre ?? 'Limpiadora'
        tipo = 'Limpiadora'
      } else {
        clave = `p-${s.casa?.propietario?.id ?? 'sin'}`
        nombre = s.casa?.propietario?.nombre ?? 'Casa sin propietario'
        tipo = 'Propietario'
      }
    } else if (s.categoria === 'alquiler') {
      // El dinero del alquiler lo paga el huésped o la plataforma, no el propietario.
      clave = 'alquileres'
      nombre = 'Alquileres (huésped / plataforma)'
      tipo = 'Cliente'
    } else {
      clave = `c-${s.casa?.propietario?.id ?? s.casa_id}`
      nombre = s.casa?.propietario?.nombre ?? s.casa?.nombre ?? 'Cliente'
      tipo = 'Cliente'
    }
    const g = mapa.get(clave) ?? { clave, nombre, tipo, servicios: [], total: 0 }
    g.servicios.push(s)
    g.total += pestana === 'pagar' ? s.importe_tercero : s.precio
    mapa.set(clave, g)
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total)
}

export function PagosPage() {
  const [pestana, setPestana] = useState<Pestana>('pagar')
  const { data, error, loading, recargar } = useData(serviciosApi.pendientes)
  const [marcando, setMarcando] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const realizados = (data ?? []).filter((s) => s.estado === 'realizado')
  const porCobrar = realizados.filter((s) => !s.cobrado)
  const porPagar = realizados.filter((s) => !s.pagado_tercero)
  const totalCobrar = porCobrar.reduce((t, s) => t + s.precio, 0)
  const totalPagar = porPagar.reduce((t, s) => t + s.importe_tercero, 0)
  const programadosSinCobrar = (data ?? []).filter((s) => s.estado === 'programado' && !s.cobrado).length

  const grupos = agrupar(pestana === 'cobrar' ? porCobrar : porPagar, pestana)

  const marcar = async (clave: string, ids: string[]) => {
    setMarcando(clave)
    setErrorAccion(null)
    try {
      await serviciosApi.actualizarVarios(
        ids,
        pestana === 'cobrar'
          ? { cobrado: true, fecha_cobro: hoyISO() }
          : { pagado_tercero: true, fecha_pago_tercero: hoyISO() },
      )
      recargar()
    } catch (err) {
      setErrorAccion(mensajeError(err))
    } finally {
      setMarcando(null)
    }
  }

  return (
    <>
      <Cabecera titulo="Cobros y pagos" subtitulo="Solo servicios marcados como realizados" />

      <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1" role="tablist">
        {(
          [
            ['pagar', 'Debes pagar', totalPagar],
            ['cobrar', 'Te deben', totalCobrar],
          ] as const
        ).map(([valor, texto, total]) => (
          <button
            key={valor}
            role="tab"
            aria-selected={pestana === valor}
            onClick={() => setPestana(valor)}
            className={`rounded-lg px-3 py-2.5 text-left transition ${pestana === valor ? 'bg-superficie shadow-sm' : 'text-stone-600'}`}
          >
            <span className="block text-sm">{texto}</span>
            <span className={`block text-lg font-semibold tabular-nums ${pestana === valor ? (valor === 'pagar' ? 'text-amber-700' : 'text-marca-700') : ''}`}>
              {loading ? '…' : euros(total)}
            </span>
          </button>
        ))}
      </div>

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {errorAccion && <div className="mb-4"><MensajeError mensaje={errorAccion} /></div>}

      {data && grupos.length === 0 && (
        <Vacio
          icono={<PartyPopper className="size-6" />}
          titulo={pestana === 'pagar' ? 'No debes nada a nadie' : 'Nadie te debe nada'}
          texto={
            pestana === 'cobrar' && programadosSinCobrar > 0
              ? `Hay ${programadosSinCobrar} servicio(s) programado(s) sin cobrar; aparecerán aquí cuando los marques como realizados.`
              : 'Todo al día.'
          }
        />
      )}

      <div className="space-y-4">
        {grupos.map((g) => (
          <Tarjeta key={g.clave}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
              <div>
                <p className="font-semibold">{g.nombre}</p>
                <p className="text-sm text-stone-500">
                  {g.tipo} · {g.servicios.length} servicio(s)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className={`text-lg font-semibold tabular-nums ${pestana === 'pagar' ? 'text-amber-700' : 'text-marca-700'}`}>{euros(g.total)}</p>
                <Boton
                  pequeno
                  variante="secundario"
                  icono={<CheckCircle2 className="size-4" />}
                  cargando={marcando === g.clave}
                  disabled={marcando !== null}
                  onClick={() => {
                    const texto = pestana === 'pagar' ? `pagado a ${g.nombre}` : `cobrado a ${g.nombre}`
                    if (window.confirm(`¿Marcar ${euros(g.total)} como ${texto}?`)) {
                      marcar(g.clave, g.servicios.map((s) => s.id))
                    }
                  }}
                >
                  {pestana === 'pagar' ? 'Marcar todo pagado' : 'Marcar todo cobrado'}
                </Boton>
              </div>
            </div>
            <ul className="divide-y divide-stone-100">
              {g.servicios.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                  <IconoCategoria servicio={s} />
                  <Link to={`/servicios/${s.id}`} className="min-w-0 flex-1 hover:underline">
                    <p className="truncate font-medium">{s.casa?.nombre}</p>
                    <p className="text-sm text-stone-500">
                      {fecha(s.fecha_inicio)}
                      {pestana === 'pagar' && !s.cobrado && <> · <Etiqueta color="ambar">aún sin cobrar</Etiqueta></>}
                    </p>
                  </Link>
                  <p className="font-medium tabular-nums">{euros(pestana === 'pagar' ? s.importe_tercero : s.precio)}</p>
                  <Boton
                    pequeno
                    variante="fantasma"
                    aria-label={pestana === 'pagar' ? 'Marcar como pagado' : 'Marcar como cobrado'}
                    title={pestana === 'pagar' ? 'Marcar como pagado' : 'Marcar como cobrado'}
                    cargando={marcando === s.id}
                    disabled={marcando !== null}
                    onClick={() => marcar(s.id, [s.id])}
                    icono={<CheckCircle2 className="size-5 text-marca-700" />}
                  />
                </li>
              ))}
            </ul>
          </Tarjeta>
        ))}
      </div>
    </>
  )
}
