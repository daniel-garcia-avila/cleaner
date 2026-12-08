import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Trash2 } from 'lucide-react'
import { productosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { numeroATexto } from '../../lib/format'
import type { CategoriaProducto } from '../../lib/types'
import { useData } from '../../lib/useData'
import {
  longitudMaxima,
  numeroEnRango,
  numeroONulo,
  requerido,
  sinErrores,
  textoONulo,
  type Errores,
} from '../../lib/validacion'
import {
  AccionesFormulario,
  AreaTexto,
  AvisoFormulario,
  Boton,
  Cabecera,
  Campo,
  Cargando,
  Casilla,
  Input,
  MensajeError,
  Select,
  Tarjeta,
} from '../../components/ui'
import { ordenCategorias, textoCategoria } from './inventarioComun'

type CampoForm =
  | 'nombre'
  | 'unidad'
  | 'cantidad'
  | 'porcentaje'
  | 'minimo'
  | 'ubicacion'
  | 'coste'
  | 'proveedor'
  | 'notas'

const vacio: Record<CampoForm, string> = {
  nombre: '',
  unidad: 'botes',
  cantidad: '0',
  porcentaje: '100',
  minimo: '',
  ubicacion: '',
  coste: '',
  proveedor: '',
  notas: '',
}

const unidadesSugeridas = ['botes', 'litros', 'unidades', 'rollos', 'paquetes', 'cajas', 'kg']

export function ProductoFormPage() {
  const { id } = useParams()
  const esNuevo = !id || id === 'nuevo'
  const navegar = useNavigate()

  const carga = useData(async () => (esNuevo ? null : productosApi.obtener(id!)), [id])

  const [form, setForm] = useState(vacio)
  const [categoria, setCategoria] = useState<CategoriaProducto>('limpieza')
  const [controlaPct, setControlaPct] = useState(true)
  const [activo, setActivo] = useState(true)
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    const p = carga.data
    if (!p) return
    setForm({
      nombre: p.nombre,
      unidad: p.unidad,
      cantidad: numeroATexto(p.cantidad),
      porcentaje: numeroATexto(p.porcentaje_restante ?? 100),
      minimo: numeroATexto(p.stock_minimo),
      ubicacion: p.ubicacion ?? '',
      coste: numeroATexto(p.coste_unitario),
      proveedor: p.proveedor ?? '',
      notas: p.notas ?? '',
    })
    setCategoria(p.categoria)
    setControlaPct(p.porcentaje_restante !== null)
    setActivo(p.activo)
  }, [carga.data])

  const cambiar = (campo: CampoForm, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores<CampoForm> = {
      nombre: requerido(form.nombre),
      unidad: requerido(form.unidad, 20),
      cantidad: numeroEnRango(form.cantidad, { min: 0, max: 999999, obligatorio: true }),
      porcentaje: controlaPct ? numeroEnRango(form.porcentaje, { min: 0, max: 100, obligatorio: true }) : undefined,
      minimo: numeroEnRango(form.minimo, { min: 0, max: 999999 }),
      ubicacion: longitudMaxima(form.ubicacion, 120),
      coste: numeroEnRango(form.coste, { min: 0, max: 999999 }),
      proveedor: longitudMaxima(form.proveedor, 120),
      notas: longitudMaxima(form.notas, 2000),
    }
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await productosApi.guardar(
        {
          nombre: form.nombre.trim(),
          categoria,
          unidad: form.unidad.trim(),
          cantidad: numeroONulo(form.cantidad)!,
          porcentaje_restante: controlaPct ? numeroONulo(form.porcentaje) : null,
          stock_minimo: numeroONulo(form.minimo),
          ubicacion: textoONulo(form.ubicacion),
          coste_unitario: numeroONulo(form.coste),
          proveedor: textoONulo(form.proveedor),
          notas: textoONulo(form.notas),
          activo,
        },
        esNuevo ? undefined : id,
      )
      navegar('/inventario')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setGuardando(false)
    }
  }

  const borrar = async () => {
    if (!window.confirm(`¿Borrar "${form.nombre}" del inventario? Esta acción no se puede deshacer.`)) return
    setBorrando(true)
    try {
      await productosApi.borrar(id!)
      navegar('/inventario')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />

  const sufijo = (texto: string) => (
    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">{texto}</span>
  )

  return (
    <>
      <Cabecera titulo={esNuevo ? 'Nuevo producto' : form.nombre || 'Producto'} volver="/inventario" />
      <Tarjeta className="max-w-2xl p-5">
        <form onSubmit={guardar} className="space-y-4" noValidate>
          <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="nombre" ayuda="P. ej. «Lejía 2 L», «Bayetas microfibra», «Papel higiénico».">
            <Input id="nombre" value={form.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={esNuevo} />
          </Campo>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Categoría" htmlFor="categoria">
              <Select id="categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaProducto)}>
                {ordenCategorias.map((c) => (
                  <option key={c} value={c}>{textoCategoria[c]}</option>
                ))}
              </Select>
            </Campo>
            <Campo etiqueta="Unidad" obligatorio error={errores.unidad} htmlFor="unidad">
              <Input id="unidad" list="unidades" value={form.unidad} error={errores.unidad} onChange={(e) => cambiar('unidad', e.target.value)} />
              <datalist id="unidades">
                {unidadesSugeridas.map((u) => <option key={u} value={u} />)}
              </datalist>
            </Campo>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta={`${form.unidad || 'Unidades'} llenos en reserva`} obligatorio error={errores.cantidad} htmlFor="cantidad" ayuda="Sin contar el que está abierto.">
              <Input id="cantidad" inputMode="decimal" value={form.cantidad} error={errores.cantidad} onChange={(e) => cambiar('cantidad', e.target.value)} />
            </Campo>
            <Campo etiqueta="Stock mínimo" error={errores.minimo} htmlFor="minimo" ayuda="Por debajo de esto se marca «Reponer». Opcional.">
              <Input id="minimo" inputMode="decimal" value={form.minimo} error={errores.minimo} onChange={(e) => cambiar('minimo', e.target.value)} />
            </Campo>
          </div>

          <div className="space-y-3 rounded-xl bg-stone-50 p-4">
            <Casilla
              id="controlaPct"
              etiqueta="Controlar el % del envase abierto"
              descripcion="Útil para líquidos (lejía, fregasuelos…). Desmárcalo para cosas que se cuentan por unidades (bayetas, rollos)."
              checked={controlaPct}
              onChange={setControlaPct}
            />
            {controlaPct && (
              <Campo etiqueta="Queda en el envase abierto" obligatorio error={errores.porcentaje} htmlFor="porcentaje">
                <div className="relative max-w-40">
                  <Input id="porcentaje" inputMode="decimal" value={form.porcentaje} error={errores.porcentaje} onChange={(e) => cambiar('porcentaje', e.target.value)} className="pr-8" />
                  {sufijo('%')}
                </div>
              </Campo>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Ubicación" error={errores.ubicacion} htmlFor="ubicacion" ayuda="Almacén, furgoneta, casa de Ana…">
              <Input id="ubicacion" value={form.ubicacion} error={errores.ubicacion} onChange={(e) => cambiar('ubicacion', e.target.value)} />
            </Campo>
            <Campo etiqueta="Coste por unidad" error={errores.coste} htmlFor="coste" ayuda="Opcional. Sirve para calcular el valor del inventario.">
              <div className="relative">
                <Input id="coste" inputMode="decimal" value={form.coste} error={errores.coste} onChange={(e) => cambiar('coste', e.target.value)} className="pr-8" />
                {sufijo('€')}
              </div>
            </Campo>
          </div>
          <Campo etiqueta="Proveedor" error={errores.proveedor} htmlFor="proveedor">
            <Input id="proveedor" value={form.proveedor} error={errores.proveedor} onChange={(e) => cambiar('proveedor', e.target.value)} />
          </Campo>
          <Campo etiqueta="Notas" error={errores.notas} htmlFor="notas">
            <AreaTexto id="notas" value={form.notas} error={errores.notas} onChange={(e) => cambiar('notas', e.target.value)} />
          </Campo>
          <Casilla id="activo" etiqueta="Activo" descripcion="Desmárcalo si ya no lo usas. No se borra." checked={activo} onChange={setActivo} />

          <AvisoFormulario mensaje={errorGeneral} />

          <AccionesFormulario>
            {!esNuevo && (
              <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                Borrar
              </Boton>
            )}
            <Boton variante="secundario" onClick={() => navegar('/inventario')}>Cancelar</Boton>
            <Boton type="submit" cargando={guardando}>Guardar</Boton>
          </AccionesFormulario>
        </form>
      </Tarjeta>
    </>
  )
}
