import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Phone, Plus, Users } from 'lucide-react'
import { limpiadorasApi } from '../../lib/api'
import { porcentaje } from '../../lib/format'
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

export function LimpiadorasPage() {
  const { data, error, loading, recargar } = useData(limpiadorasApi.listar)
  const [busqueda, setBusqueda] = useState('')

  const filtradas = (data ?? [])
    .filter((l) => coincide(l.nombre, busqueda) || coincide(l.telefono, busqueda))
    .sort((a, b) => Number(b.activa) - Number(a.activa))

  return (
    <>
      <Cabecera
        titulo="Limpiadoras"
        subtitulo="Personal subcontratado"
        accion={
          <BotonEnlace to="/limpiadoras/nueva" icono={<Plus className="size-5" />}>
            Nueva limpiadora
          </BotonEnlace>
        }
      />

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}

      {data && data.length === 0 && (
        <Vacio
          icono={<Users className="size-6" />}
          titulo="Aún no hay limpiadoras"
          texto="Añade a las personas que subcontratas y el % que se llevan normalmente. En cada servicio podrás cambiarlo."
          accion={
            <BotonEnlace to="/limpiadoras/nueva" icono={<Plus className="size-5" />}>
              Añadir la primera
            </BotonEnlace>
          }
        />
      )}

      {data && data.length > 0 && (
        <>
          <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre o teléfono" />
          {filtradas.length === 0 ? (
            <p className="py-8 text-center text-stone-500">Ninguna limpiadora coincide con la búsqueda.</p>
          ) : (
            <Tarjeta className="divide-y divide-stone-100">
              {filtradas.map((l) => (
                <Link key={l.id} to={`/limpiadoras/${l.id}`} className={`flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 ${l.activa ? '' : 'opacity-60'}`}>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 font-semibold text-marca-800">
                    {l.nombre.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium">{l.nombre}</p>
                      {!l.activa && <Etiqueta>Inactiva</Etiqueta>}
                    </div>
                    {l.telefono && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-stone-500">
                        <Phone className="size-3.5" /> {l.telefono}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{porcentaje(l.porcentaje_defecto)}</p>
                    <p className="text-xs text-stone-500">por defecto</p>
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
