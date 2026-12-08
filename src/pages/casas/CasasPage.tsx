import { useState } from 'react'
import { Link } from 'react-router'
import { Building2, ChevronRight, MapPin, Plus, UserRound } from 'lucide-react'
import { casasApi } from '../../lib/api'
import { useData } from '../../lib/useData'
import {
  BotonEnlace,
  Buscador,
  Cabecera,
  Cargando,
  Etiqueta,
  MensajeError,
  Tarjeta,
  Vacio,
  coincide,
} from '../../components/ui'

export function CasasPage() {
  const { data, error, loading, recargar } = useData(casasApi.listar)
  const [busqueda, setBusqueda] = useState('')
  const [verInactivas, setVerInactivas] = useState(false)

  const filtradas = (data ?? [])
    .filter((c) => verInactivas || c.activa)
    .filter(
      (c) =>
        coincide(c.nombre, busqueda) ||
        coincide(c.direccion, busqueda) ||
        coincide(c.ciudad, busqueda) ||
        coincide(c.propietario?.nombre, busqueda),
    )
  const inactivas = (data ?? []).filter((c) => !c.activa).length

  return (
    <>
      <Cabecera
        titulo="Casas"
        subtitulo={data ? `${data.filter((c) => c.activa).length} activas` : undefined}
        accion={
          <BotonEnlace to="/casas/nueva" icono={<Plus className="size-5" />}>
            Nueva casa
          </BotonEnlace>
        }
      />

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}

      {data && data.length === 0 && (
        <Vacio
          icono={<Building2 className="size-6" />}
          titulo="Tu catálogo de casas está vacío"
          texto="Añade cada casa una sola vez con su dirección y propietario. Después podrás programarle limpiezas y alquileres."
          accion={
            <BotonEnlace to="/casas/nueva" icono={<Plus className="size-5" />}>
              Añadir la primera casa
            </BotonEnlace>
          }
        />
      )}

      {data && data.length > 0 && (
        <>
          <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, dirección, ciudad o propietario" />
          {inactivas > 0 && (
            <label className="mb-3 flex items-center gap-2 text-sm text-stone-600">
              <input type="checkbox" className="size-4 accent-marca-700" checked={verInactivas} onChange={(e) => setVerInactivas(e.target.checked)} />
              Mostrar también las inactivas ({inactivas})
            </label>
          )}
          {filtradas.length === 0 ? (
            <p className="py-8 text-center text-stone-500">Ninguna casa coincide con la búsqueda.</p>
          ) : (
            <Tarjeta className="divide-y divide-stone-100">
              {filtradas.map((c) => (
                <Link key={c.id} to={`/casas/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50">
                  <div className="rounded-lg bg-stone-100 p-2 text-stone-600">
                    <Building2 className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{c.nombre}</p>
                      {!c.activa && <Etiqueta>Inactiva</Etiqueta>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-stone-500">
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{[c.direccion, c.ciudad].filter(Boolean).join(', ')}</span>
                      </span>
                      {c.propietario && (
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="size-3.5" /> {c.propietario.nombre}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-stone-400" />
                </Link>
              ))}
            </Tarjeta>
          )}
        </>
      )}
    </>
  )
}
