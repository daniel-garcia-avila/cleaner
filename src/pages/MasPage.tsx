import { Link } from 'react-router'
import { ChevronRight, LogOut } from 'lucide-react'
import { secundarios } from '../components/Layout'
import { Cabecera, Tarjeta } from '../components/ui'
import { useAuth } from '../lib/auth'
import { SelectorTema } from '../components/SelectorTema'

/** Menú "Más" de la barra inferior en el móvil. */
export function MasPage() {
  const { cerrarSesion, session } = useAuth()
  return (
    <>
      <Cabecera titulo="Más opciones" subtitulo={session?.user.email} />
      <Tarjeta className="divide-y divide-stone-100">
        {secundarios.map(({ to, texto, icono: Icono }) => (
          <Link key={to} to={to} className="flex items-center gap-3 px-4 py-4 hover:bg-stone-50">
            <Icono className="size-5 text-marca-700" />
            <span className="flex-1 font-medium">{texto}</span>
            <ChevronRight className="size-5 text-stone-400" />
          </Link>
        ))}
        <button
          onClick={cerrarSesion}
          className="flex w-full items-center gap-3 px-4 py-4 text-left text-red-700 hover:bg-red-50"
        >
          <LogOut className="size-5" />
          <span className="font-medium">Cerrar sesión</span>
        </button>
      </Tarjeta>

      <h2 className="mb-2 mt-6 px-1 text-sm font-semibold text-stone-500">Apariencia</h2>
      <Tarjeta className="p-3">
        <SelectorTema />
      </Tarjeta>
    </>
  )
}
