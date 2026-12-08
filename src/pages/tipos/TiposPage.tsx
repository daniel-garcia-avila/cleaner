import { Link } from 'react-router'
import { ChevronRight, Plus, Tags } from 'lucide-react'
import { tiposApi } from '../../lib/api'
import { euros, porcentaje } from '../../lib/format'
import type { Categoria, TipoServicio } from '../../lib/types'
import { useData } from '../../lib/useData'
import { BotonEnlace, Cabecera, Cargando, Etiqueta, MensajeError, Tarjeta, Vacio } from '../../components/ui'
import { IconoCategoria } from '../../components/ServicioFila'

const titulos: Record<Categoria, string> = { limpieza: 'Limpiezas', alquiler: 'Alquileres' }

function Grupo({ categoria, tipos }: { categoria: Categoria; tipos: TipoServicio[] }) {
  if (tipos.length === 0) return null
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">{titulos[categoria]}</h2>
      <Tarjeta className="divide-y divide-stone-100">
        {tipos.map((t) => (
          <Link key={t.id} to={`/tipos/${t.id}`} className={`flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 ${t.activo ? '' : 'opacity-60'}`}>
            <IconoCategoria servicio={t} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium">{t.nombre}</p>
                {!t.activo && <Etiqueta>Inactivo</Etiqueta>}
              </div>
              <p className="mt-0.5 text-sm text-stone-500">
                {t.precio_defecto !== null ? euros(t.precio_defecto) : 'Sin precio fijo'}
                {t.porcentaje_empresa_defecto !== null &&
                  ` · ${categoria === 'alquiler' ? 'comisión' : 'empresa'} ${porcentaje(t.porcentaje_empresa_defecto)}`}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-stone-400" />
          </Link>
        ))}
      </Tarjeta>
    </section>
  )
}

export function TiposPage() {
  const { data, error, loading, recargar } = useData(tiposApi.listar)

  return (
    <>
      <Cabecera
        titulo="Tipos de servicio"
        subtitulo="Tus cuotas: precio y reparto que se proponen al crear un servicio"
        accion={
          <BotonEnlace to="/tipos/nuevo" icono={<Plus className="size-5" />}>
            Nuevo tipo
          </BotonEnlace>
        }
      />
      {loading && <Cargando />}
      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {data && data.length === 0 && (
        <Vacio
          icono={<Tags className="size-6" />}
          titulo="No hay tipos de servicio"
          texto="Crea tus cuotas (p. ej. «Limpieza estándar 60 €») para no tener que escribir el precio cada vez."
          accion={<BotonEnlace to="/tipos/nuevo" icono={<Plus className="size-5" />}>Crear el primero</BotonEnlace>}
        />
      )}
      {data && data.length > 0 && (
        <>
          <Grupo categoria="limpieza" tipos={data.filter((t) => t.categoria === 'limpieza')} />
          <Grupo categoria="alquiler" tipos={data.filter((t) => t.categoria === 'alquiler')} />
        </>
      )}
    </>
  )
}
