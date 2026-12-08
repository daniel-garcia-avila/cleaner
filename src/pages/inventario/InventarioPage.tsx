import { useEffect, useState } from 'react'
import { AlertTriangle, Package, Plus } from 'lucide-react'
import { productosApi } from '../../lib/api'
import { euros } from '../../lib/format'
import type { CategoriaProducto, Producto } from '../../lib/types'
import { useData } from '../../lib/useData'
import {
  BotonEnlace,
  Buscador,
  Cabecera,
  Cargando,
  MensajeError,
  Select,
  Vacio,
  coincide,
} from '../../components/ui'
import { ProductoTarjeta } from './ProductoTarjeta'
import { ordenCategorias, textoCategoria } from './inventarioComun'

export function InventarioPage() {
  const carga = useData(productosApi.listar)
  const [productos, setProductos] = useState<Producto[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState<CategoriaProducto | ''>('')
  const [soloReponer, setSoloReponer] = useState(false)
  const [verInactivos, setVerInactivos] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  useEffect(() => {
    if (carga.data) setProductos(carga.data)
  }, [carga.data])

  const actualizar = (p: Producto) => {
    setErrorAccion(null)
    setProductos((lista) => lista.map((x) => (x.id === p.id ? p : x)))
  }

  const activos = productos.filter((p) => p.activo)
  const porReponer = activos.filter((p) => p.por_reponer)
  const inactivos = productos.length - activos.length
  const valor = activos.reduce((t, p) => t + (p.coste_unitario ?? 0) * p.stock_estimado, 0)

  const visibles = productos
    .filter((p) => verInactivos || p.activo)
    .filter((p) => !soloReponer || p.por_reponer)
    .filter((p) => !categoria || p.categoria === categoria)
    .filter((p) => coincide(p.nombre, busqueda) || coincide(p.ubicacion, busqueda) || coincide(p.proveedor, busqueda))

  return (
    <>
      <Cabecera
        titulo="Inventario"
        subtitulo={
          carga.data
            ? `${activos.length} productos${valor > 0 ? ` · valor estimado ${euros(valor)}` : ''}`
            : 'Material y productos de limpieza'
        }
        accion={
          <BotonEnlace to="/inventario/nuevo" icono={<Plus className="size-5" />}>
            Nuevo producto
          </BotonEnlace>
        }
      />

      {carga.loading && <Cargando />}
      {carga.error && <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />}

      {carga.data && productos.length === 0 && (
        <Vacio
          icono={<Package className="size-6" />}
          titulo="El inventario está vacío"
          texto="Añade tus productos de limpieza, utensilios y consumibles (papel, jabón de manos…) para saber qué queda y qué hay que comprar."
          accion={<BotonEnlace to="/inventario/nuevo" icono={<Plus className="size-5" />}>Añadir el primero</BotonEnlace>}
        />
      )}

      {productos.length > 0 && (
        <>
          {porReponer.length > 0 && (
            <button
              type="button"
              onClick={() => setSoloReponer((v) => !v)}
              className="mb-4 flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-amber-900 hover:border-amber-700"
              aria-pressed={soloReponer}
            >
              <AlertTriangle className="size-5 shrink-0 text-amber-700" />
              <span className="flex-1">
                <strong>{porReponer.length}</strong> producto(s) por reponer:{' '}
                {porReponer.slice(0, 4).map((p) => p.nombre).join(', ')}
                {porReponer.length > 4 && '…'}
              </span>
              <span className="text-sm font-medium text-amber-800 underline">{soloReponer ? 'Ver todos' : 'Ver solo estos'}</span>
            </button>
          )}

          <div className="mb-1 grid gap-2 sm:grid-cols-[1fr_auto]">
            <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, ubicación o proveedor" />
            <Select aria-label="Filtrar por categoría" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaProducto | '')} className="mb-4">
              <option value="">Todas las categorías</option>
              {ordenCategorias.map((c) => (
                <option key={c} value={c}>{textoCategoria[c]}</option>
              ))}
            </Select>
          </div>
          {inactivos > 0 && (
            <label className="mb-3 flex items-center gap-2 text-sm text-stone-600">
              <input type="checkbox" className="size-4 accent-marca-700" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
              Mostrar también los inactivos ({inactivos})
            </label>
          )}

          {errorAccion && <div className="mb-4"><MensajeError mensaje={errorAccion} /></div>}

          {visibles.length === 0 ? (
            <p className="py-8 text-center text-stone-500">Ningún producto coincide con los filtros.</p>
          ) : (
            <div className="space-y-6">
              {ordenCategorias.map((cat) => {
                const lista = visibles.filter((p) => p.categoria === cat)
                if (lista.length === 0) return null
                return (
                  <section key={cat}>
                    <h2 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-stone-500">{textoCategoria[cat]}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {lista.map((p) => (
                        <ProductoTarjeta key={p.id} producto={p} onActualizado={actualizar} onError={setErrorAccion} />
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </>
      )}
    </>
  )
}
