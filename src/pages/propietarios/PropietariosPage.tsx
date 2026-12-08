import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Mail, Phone, Plus, UserRound } from 'lucide-react'
import { propietariosApi } from '../../lib/api'
import { useData } from '../../lib/useData'
import {
  BotonEnlace,
  Buscador,
  Cabecera,
  Cargando,
  MensajeError,
  Tarjeta,
  Vacio,
  coincide,
} from '../../components/ui'

export function PropietariosPage() {
  const { data, error, loading, recargar } = useData(propietariosApi.listar)
  const [busqueda, setBusqueda] = useState('')

  const filtrados = (data ?? []).filter(
    (p) => coincide(p.nombre, busqueda) || coincide(p.telefono, busqueda) || coincide(p.email, busqueda),
  )

  return (
    <>
      <Cabecera
        titulo="Propietarios"
        subtitulo="Dueños de las casas que gestionas"
        accion={
          <BotonEnlace to="/propietarios/nuevo" icono={<Plus className="size-5" />}>
            Nuevo propietario
          </BotonEnlace>
        }
      />

      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}

      {data && data.length === 0 && (
        <Vacio
          icono={<UserRound className="size-6" />}
          titulo="Todavía no hay propietarios"
          texto="Añade a los dueños de las casas para tener su contacto a mano y asignarles sus casas."
          accion={
            <BotonEnlace to="/propietarios/nuevo" icono={<Plus className="size-5" />}>
              Añadir el primero
            </BotonEnlace>
          }
        />
      )}

      {data && data.length > 0 && (
        <>
          <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, teléfono o email" />
          {filtrados.length === 0 ? (
            <p className="py-8 text-center text-stone-500">Ningún propietario coincide con la búsqueda.</p>
          ) : (
            <Tarjeta className="divide-y divide-stone-100">
              {filtrados.map((p) => (
                <Link
                  key={p.id}
                  to={`/propietarios/${p.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.nombre}</p>
                    <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-stone-500">
                      {p.telefono && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="size-3.5" /> {p.telefono}
                        </span>
                      )}
                      {p.email && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <Mail className="size-3.5" /> <span className="truncate">{p.email}</span>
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
