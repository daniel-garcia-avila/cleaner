import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CalendarPlus, Trash2 } from 'lucide-react'
import { casasApi, propietariosApi, serviciosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { numeroATexto } from '../../lib/format'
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
  BotonEnlace,
  Cabecera,
  Campo,
  Cargando,
  Casilla,
  Input,
  MensajeError,
  Select,
  Tarjeta,
} from '../../components/ui'
import { ServicioFila } from '../../components/ServicioFila'

type CampoForm =
  | 'nombre'
  | 'direccion'
  | 'ciudad'
  | 'propietario_id'
  | 'habitaciones'
  | 'banos'
  | 'metros'
  | 'notas'

const vacio: Record<CampoForm, string> = {
  nombre: '',
  direccion: '',
  ciudad: '',
  propietario_id: '',
  habitaciones: '',
  banos: '',
  metros: '',
  notas: '',
}

export function CasaFormPage() {
  const { id } = useParams()
  const esNueva = !id || id === 'nueva'
  const navegar = useNavigate()

  const carga = useData(async () => (esNueva ? null : casasApi.obtener(id!)), [id])
  const propietarios = useData(propietariosApi.listar)
  const historial = useData(
    async () => (esNueva ? [] : (await serviciosApi.listar({ casaId: id })).reverse().slice(0, 15)),
    [id],
  )

  const [form, setForm] = useState(vacio)
  const [activa, setActiva] = useState(true)
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    const c = carga.data
    if (!c) return
    setForm({
      nombre: c.nombre,
      direccion: c.direccion,
      ciudad: c.ciudad ?? '',
      propietario_id: c.propietario_id ?? '',
      habitaciones: numeroATexto(c.habitaciones),
      banos: numeroATexto(c.banos),
      metros: numeroATexto(c.metros),
      notas: c.notas ?? '',
    })
    setActiva(c.activa)
  }, [carga.data])

  const cambiar = (campo: CampoForm, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores<CampoForm> = {
      nombre: requerido(form.nombre),
      direccion: requerido(form.direccion, 250),
      ciudad: longitudMaxima(form.ciudad, 120),
      habitaciones: numeroEnRango(form.habitaciones, { min: 0, max: 50, entero: true }),
      banos: numeroEnRango(form.banos, { min: 0, max: 50, entero: true }),
      metros: numeroEnRango(form.metros, { min: 1, max: 10000, entero: true }),
      notas: longitudMaxima(form.notas, 2000),
    }
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      const guardada = await casasApi.guardar(
        {
          nombre: form.nombre.trim(),
          direccion: form.direccion.trim(),
          ciudad: textoONulo(form.ciudad),
          propietario_id: form.propietario_id || null,
          habitaciones: numeroONulo(form.habitaciones),
          banos: numeroONulo(form.banos),
          metros: numeroONulo(form.metros),
          notas: textoONulo(form.notas),
          activa,
        },
        esNueva ? undefined : id,
      )
      navegar(esNueva ? `/casas/${guardada.id}` : '/casas')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setGuardando(false)
    }
  }

  const borrar = async () => {
    if (!window.confirm(`¿Borrar la casa "${form.nombre}"? Esta acción no se puede deshacer.`)) return
    setBorrando(true)
    setErrorGeneral(null)
    try {
      await casasApi.borrar(id!)
      navegar('/casas')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />

  return (
    <>
      <Cabecera
        titulo={esNueva ? 'Nueva casa' : form.nombre || 'Casa'}
        volver="/casas"
        accion={
          !esNueva && (
            <BotonEnlace to={`/servicios/nuevo?casa=${id}`} icono={<CalendarPlus className="size-5" />}>
              Programar servicio
            </BotonEnlace>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Tarjeta className="p-5 lg:col-span-3">
          <form onSubmit={guardar} className="space-y-4" noValidate>
            <Campo etiqueta="Nombre o alias" obligatorio error={errores.nombre} htmlFor="nombre" ayuda="Cómo la llamas tú, p. ej. «Ático Playa» o «Chalet Pérez».">
              <Input id="nombre" value={form.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={esNueva} />
            </Campo>
            <Campo etiqueta="Dirección" obligatorio error={errores.direccion} htmlFor="direccion">
              <Input id="direccion" value={form.direccion} error={errores.direccion} onChange={(e) => cambiar('direccion', e.target.value)} autoComplete="street-address" />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Ciudad" error={errores.ciudad} htmlFor="ciudad">
                <Input id="ciudad" value={form.ciudad} error={errores.ciudad} onChange={(e) => cambiar('ciudad', e.target.value)} />
              </Campo>
              <Campo
                etiqueta="Propietario"
                htmlFor="propietario"
                ayuda={<Link to="/propietarios/nuevo" className="text-marca-700 underline">Crear propietario nuevo</Link>}
              >
                <Select id="propietario" value={form.propietario_id} onChange={(e) => cambiar('propietario_id', e.target.value)} disabled={propietarios.loading}>
                  <option value="">{propietarios.loading ? 'Cargando…' : 'Sin propietario'}</option>
                  {propietarios.data?.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </Select>
              </Campo>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Campo etiqueta="Habitaciones" error={errores.habitaciones} htmlFor="habitaciones">
                <Input id="habitaciones" inputMode="numeric" value={form.habitaciones} error={errores.habitaciones} onChange={(e) => cambiar('habitaciones', e.target.value)} />
              </Campo>
              <Campo etiqueta="Baños" error={errores.banos} htmlFor="banos">
                <Input id="banos" inputMode="numeric" value={form.banos} error={errores.banos} onChange={(e) => cambiar('banos', e.target.value)} />
              </Campo>
              <Campo etiqueta="m²" error={errores.metros} htmlFor="metros">
                <Input id="metros" inputMode="numeric" value={form.metros} error={errores.metros} onChange={(e) => cambiar('metros', e.target.value)} />
              </Campo>
            </div>
            <Campo
              etiqueta="Notas"
              error={errores.notas}
              htmlFor="notas"
              ayuda="Dónde están las llaves, particularidades… No guardes aquí códigos de alarma ni de cajas de llaves."
            >
              <AreaTexto id="notas" value={form.notas} error={errores.notas} onChange={(e) => cambiar('notas', e.target.value)} />
            </Campo>
            <Casilla id="activa" etiqueta="Casa activa" descripcion="Desmárcala si ya no trabajas con esta casa. Se conserva su historial." checked={activa} onChange={setActiva} />

            <AvisoFormulario mensaje={errorGeneral} />

            <AccionesFormulario>
              {!esNueva && (
                <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                  Borrar
                </Boton>
              )}
              <Boton variante="secundario" onClick={() => navegar('/casas')}>Cancelar</Boton>
              <Boton type="submit" cargando={guardando}>Guardar</Boton>
            </AccionesFormulario>
          </form>
        </Tarjeta>

        {!esNueva && (
          <Tarjeta className="self-start lg:col-span-2">
            <h2 className="border-b border-stone-100 px-4 py-3 font-semibold">Últimos servicios</h2>
            {historial.loading && <p className="p-4 text-sm text-stone-500">Cargando…</p>}
            {historial.error && <p className="p-4 text-sm text-red-700">{historial.error}</p>}
            {historial.data?.length === 0 && (
              <p className="p-4 text-sm text-stone-500">Esta casa aún no tiene servicios.</p>
            )}
            <div className="divide-y divide-stone-100">
              {historial.data?.map((s) => <ServicioFila key={s.id} s={s} ocultarCasa />)}
            </div>
          </Tarjeta>
        )}
      </div>
    </>
  )
}
