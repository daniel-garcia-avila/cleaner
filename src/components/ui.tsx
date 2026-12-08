import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router'
import { AlertCircle, ChevronLeft, Loader2, RotateCw } from 'lucide-react'

function cx(...clases: (string | false | null | undefined)[]) {
  return clases.filter(Boolean).join(' ')
}

// ----------------------------------------------------------------- Botones
type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma'

const estilosBoton: Record<Variante, string> = {
  primario: 'bg-acento text-white hover:bg-acento-hover shadow-sm',
  secundario: 'bg-superficie text-stone-800 border border-stone-300 hover:bg-stone-100',
  peligro: 'bg-superficie text-red-700 border border-red-200 hover:bg-red-50',
  fantasma: 'text-stone-700 hover:bg-stone-100',
}

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  cargando?: boolean
  icono?: ReactNode
  pequeno?: boolean
}

export function Boton({
  variante = 'primario',
  cargando = false,
  icono,
  pequeno = false,
  className,
  children,
  disabled,
  type = 'button',
  ...resto
}: BotonProps) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-500 focus-visible:ring-offset-2 focus-visible:ring-offset-superficie',
        'disabled:cursor-not-allowed disabled:opacity-60',
        pequeno ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-4',
        estilosBoton[variante],
        className,
      )}
      {...resto}
    >
      {cargando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icono}
      {children}
    </button>
  )
}

export function BotonEnlace({
  to,
  icono,
  children,
  variante = 'primario',
}: {
  to: string
  icono?: ReactNode
  children: ReactNode
  variante?: Variante
}) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-500 focus-visible:ring-offset-2 focus-visible:ring-offset-superficie',
        estilosBoton[variante],
      )}
    >
      {icono}
      {children}
    </Link>
  )
}

// ----------------------------------------------------------------- Formularios
interface CampoProps {
  etiqueta: string
  error?: string
  ayuda?: ReactNode
  obligatorio?: boolean
  children: ReactNode
  htmlFor?: string
}

export function Campo({ etiqueta, error, ayuda, obligatorio, children, htmlFor }: CampoProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-stone-700">
        {etiqueta}
        {obligatorio && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : ayuda ? (
        <p className="text-sm text-stone-500">{ayuda}</p>
      ) : null}
    </div>
  )
}

const estiloInput = (error?: string) =>
  cx(
    'min-h-11 w-full rounded-lg border bg-superficie px-3 text-base text-stone-900 placeholder:text-stone-400',
    'focus:outline-none focus:ring-2 focus:ring-marca-500 focus:border-marca-500',
    'disabled:bg-stone-100 disabled:text-stone-500',
    error ? 'border-red-400' : 'border-stone-300',
  )

export function Input({ error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  return <input className={cx(estiloInput(error), className)} aria-invalid={!!error} {...p} />
}

export function Select({
  error,
  className,
  children,
  ...p
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  return (
    <select className={cx(estiloInput(error), 'pr-8', className)} aria-invalid={!!error} {...p}>
      {children}
    </select>
  )
}

export function AreaTexto({
  error,
  className,
  ...p
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }) {
  return (
    <textarea
      rows={3}
      className={cx(estiloInput(error), 'py-2', className)}
      aria-invalid={!!error}
      {...p}
    />
  )
}

export function Casilla({
  etiqueta,
  descripcion,
  checked,
  onChange,
  id,
}: {
  etiqueta: string
  descripcion?: string
  checked: boolean
  onChange: (v: boolean) => void
  id: string
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-lg py-1">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 rounded border-stone-300 accent-marca-700"
      />
      <span>
        <span className="font-medium text-stone-800">{etiqueta}</span>
        {descripcion && <span className="block text-sm text-stone-500">{descripcion}</span>}
      </span>
    </label>
  )
}

// ----------------------------------------------------------------- Estructura
export function Tarjeta({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-xl border border-stone-200 bg-superficie shadow-sm', className)}>
      {children}
    </div>
  )
}

export function Cabecera({
  titulo,
  subtitulo,
  accion,
  volver,
}: {
  titulo: string
  subtitulo?: ReactNode
  accion?: ReactNode
  volver?: string
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {volver && (
          <Link
            to={volver}
            className="mb-1 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800"
          >
            <ChevronLeft className="size-4" aria-hidden /> Volver
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 text-stone-500">{subtitulo}</p>}
      </div>
      {accion}
    </div>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-stone-500" role="status">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {texto}
    </div>
  )
}

export function MensajeError({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <div
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 sm:flex-row sm:items-center"
      role="alert"
    >
      <AlertCircle className="size-5 shrink-0" aria-hidden />
      <p className="flex-1">{mensaje}</p>
      {onReintentar && (
        <Boton variante="secundario" pequeno onClick={onReintentar} icono={<RotateCw className="size-4" />}>
          Reintentar
        </Boton>
      )}
    </div>
  )
}

export function Vacio({
  icono,
  titulo,
  texto,
  accion,
}: {
  icono: ReactNode
  titulo: string
  texto?: string
  accion?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-stone-300 bg-superficie px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-marca-50 p-3 text-marca-700">{icono}</div>
      <p className="font-medium text-stone-800">{titulo}</p>
      {texto && <p className="mt-1 max-w-sm text-sm text-stone-500">{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}

type ColorEtiqueta = 'gris' | 'verde' | 'ambar' | 'rojo' | 'azul' | 'marca'
const coloresEtiqueta: Record<ColorEtiqueta, string> = {
  gris: 'bg-stone-100 text-stone-700',
  verde: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ambar: 'bg-amber-50 text-amber-800 ring-amber-200',
  rojo: 'bg-red-50 text-red-700 ring-red-200',
  azul: 'bg-sky-50 text-sky-700 ring-sky-200',
  marca: 'bg-marca-50 text-marca-800 ring-marca-200',
}

export function Etiqueta({ color = 'gris', children }: { color?: ColorEtiqueta; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-transparent',
        coloresEtiqueta[color],
      )}
    >
      {children}
    </span>
  )
}

/** Error general de un formulario (p. ej. fallo al guardar). */
export function AvisoFormulario({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {mensaje}
    </div>
  )
}

/** Barra de botones al final de un formulario. */
export function AccionesFormulario({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-stone-200 pt-5 sm:flex-row sm:justify-end">
      {children}
    </div>
  )
}

export function Buscador({
  valor,
  onCambio,
  placeholder = 'Buscar…',
}: {
  valor: string
  onCambio: (v: string) => void
  placeholder?: string
}) {
  return (
    <Input
      type="search"
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="mb-4"
    />
  )
}

/** Normaliza texto para buscar sin tildes ni mayúsculas. */
export function coincide(texto: string | null | undefined, busqueda: string): boolean {
  const n = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return n(texto ?? '').includes(n(busqueda.trim()))
}
