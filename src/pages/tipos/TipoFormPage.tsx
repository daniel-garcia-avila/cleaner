import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Trash2 } from 'lucide-react'
import { tiposApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { numeroATexto } from '../../lib/format'
import type { Categoria } from '../../lib/types'
import { useData } from '../../lib/useData'
import { numeroEnRango, numeroONulo, requerido, sinErrores, type Errores } from '../../lib/validacion'
import {
  AccionesFormulario,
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

type CampoForm = 'nombre' | 'precio' | 'porcentaje'

export function TipoFormPage() {
  const { id } = useParams()
  const esNuevo = !id || id === 'nuevo'
  const navegar = useNavigate()

  const carga = useData(async () => (esNuevo ? null : tiposApi.obtener(id!)), [id])

  const [form, setForm] = useState<Record<CampoForm, string>>({ nombre: '', precio: '', porcentaje: '' })
  const [categoria, setCategoria] = useState<Categoria>('limpieza')
  const [activo, setActivo] = useState(true)
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    const t = carga.data
    if (!t) return
    setForm({
      nombre: t.nombre,
      precio: numeroATexto(t.precio_defecto === null ? null : Number(t.precio_defecto)),
      porcentaje: numeroATexto(t.porcentaje_empresa_defecto === null ? null : Number(t.porcentaje_empresa_defecto)),
    })
    setCategoria(t.categoria)
    setActivo(t.activo)
  }, [carga.data])

  const cambiar = (campo: CampoForm, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores<CampoForm> = {
      nombre: requerido(form.nombre),
      precio: numeroEnRango(form.precio, { min: 0, max: 99999999 }),
      porcentaje: numeroEnRango(form.porcentaje, { min: 0, max: 100 }),
    }
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await tiposApi.guardar(
        {
          nombre: form.nombre.trim(),
          categoria,
          precio_defecto: numeroONulo(form.precio),
          porcentaje_empresa_defecto: numeroONulo(form.porcentaje),
          activo,
        },
        esNuevo ? undefined : id,
      )
      navegar('/tipos')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setGuardando(false)
    }
  }

  const borrar = async () => {
    if (!window.confirm(`¿Borrar el tipo "${form.nombre}"? Los servicios que lo usaban se conservan.`)) return
    setBorrando(true)
    try {
      await tiposApi.borrar(id!)
      navegar('/tipos')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />

  const esAlquiler = categoria === 'alquiler'

  return (
    <>
      <Cabecera titulo={esNuevo ? 'Nuevo tipo de servicio' : form.nombre || 'Tipo de servicio'} volver="/tipos" />
      <Tarjeta className="max-w-2xl p-5">
        <form onSubmit={guardar} className="space-y-4" noValidate>
          <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="nombre">
            <Input id="nombre" value={form.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={esNuevo} />
          </Campo>
          <Campo etiqueta="Categoría" htmlFor="categoria">
            <Select id="categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria)}>
              <option value="limpieza">Limpieza (se reparte con la limpiadora)</option>
              <option value="alquiler">Alquiler (la empresa cobra comisión al propietario)</option>
            </Select>
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta={esAlquiler ? 'Importe habitual del alquiler' : 'Precio por defecto'}
              error={errores.precio}
              htmlFor="precio"
              ayuda="Opcional. Déjalo vacío si cambia cada vez."
            >
              <div className="relative">
                <Input id="precio" inputMode="decimal" value={form.precio} error={errores.precio} onChange={(e) => cambiar('precio', e.target.value)} className="pr-8" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">€</span>
              </div>
            </Campo>
            <Campo
              etiqueta={esAlquiler ? 'Comisión de la empresa' : '% para la empresa'}
              error={errores.porcentaje}
              htmlFor="porcentaje"
              ayuda={esAlquiler ? 'Opcional. El resto es para el propietario.' : 'Opcional. Si lo dejas vacío se usa el % de la limpiadora.'}
            >
              <div className="relative">
                <Input id="porcentaje" inputMode="decimal" value={form.porcentaje} error={errores.porcentaje} onChange={(e) => cambiar('porcentaje', e.target.value)} className="pr-8" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">%</span>
              </div>
            </Campo>
          </div>
          <Casilla id="activo" etiqueta="Activo" descripcion="Si lo desmarcas, no aparecerá al crear servicios nuevos." checked={activo} onChange={setActivo} />

          <AvisoFormulario mensaje={errorGeneral} />

          <AccionesFormulario>
            {!esNuevo && (
              <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                Borrar
              </Boton>
            )}
            <Boton variante="secundario" onClick={() => navegar('/tipos')}>Cancelar</Boton>
            <Boton type="submit" cargando={guardando}>Guardar</Boton>
          </AccionesFormulario>
        </form>
      </Tarjeta>
    </>
  )
}
