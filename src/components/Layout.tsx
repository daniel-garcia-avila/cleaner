import { NavLink, Outlet } from 'react-router'
import {
  BarChart3,
  CalendarDays,
  Home,
  LogOut,
  Menu,
  Sparkles,
  Tags,
  UserRound,
  Users,
  Wallet,
  Building2,
  Package,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { useAuth } from '../lib/auth'
import { SelectorTema } from './SelectorTema'

interface Enlace {
  to: string
  texto: string
  icono: ComponentType<{ className?: string }>
}

const principales: Enlace[] = [
  { to: '/', texto: 'Inicio', icono: Home },
  { to: '/servicios', texto: 'Servicios', icono: CalendarDays },
  { to: '/casas', texto: 'Casas', icono: Building2 },
  { to: '/inventario', texto: 'Inventario', icono: Package },
  { to: '/pagos', texto: 'Pagos', icono: Wallet },
]

export const secundarios: Enlace[] = [
  { to: '/resumen', texto: 'Resumen mensual', icono: BarChart3 },
  { to: '/limpiadoras', texto: 'Limpiadoras', icono: Users },
  { to: '/propietarios', texto: 'Propietarios', icono: UserRound },
  { to: '/tipos', texto: 'Tipos de servicio', icono: Tags },
]

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="rounded-lg bg-acento p-1.5 text-white">
        <Sparkles className="size-5" aria-hidden />
      </div>
      <span className="text-lg font-bold tracking-tight text-stone-900">CLEANER</span>
    </div>
  )
}

export function Layout() {
  const { cerrarSesion, session } = useAuth()

  const claseLateral = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors ${
      isActive ? 'bg-marca-50 text-marca-800' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`

  return (
    <div className="min-h-dvh md:flex">
      {/* Menú lateral (ordenador) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-stone-200 bg-superficie p-4 md:flex">
        <div className="mb-6 px-2">
          <Logo />
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Principal">
          {principales.map(({ to, texto, icono: Icono }) => (
            <NavLink key={to} to={to} end={to === '/'} className={claseLateral}>
              <Icono className="size-5" /> {texto}
            </NavLink>
          ))}
          <div className="my-3 border-t border-stone-200" />
          {secundarios.map(({ to, texto, icono: Icono }) => (
            <NavLink key={to} to={to} className={claseLateral}>
              <Icono className="size-5" /> {texto}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-stone-200 pt-3">
          <div className="mb-3">
            <SelectorTema />
          </div>
          <p className="truncate px-3 pb-2 text-xs text-stone-500">{session?.user.email}</p>
          <button
            onClick={cerrarSesion}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-stone-600 hover:bg-stone-100"
          >
            <LogOut className="size-5" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Cabecera (móvil) */}
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-superficie/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
      </header>

      <main className="pb-barra mx-auto w-full max-w-5xl flex-1 px-4 pt-5 md:px-8 md:pt-8">
        <Outlet />
      </main>

      {/* Barra inferior (móvil) */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-superficie md:hidden"
        aria-label="Principal"
      >
        <div className="grid grid-cols-6">
          {[...principales, { to: '/mas', texto: 'Más', icono: Menu }].map(({ to, texto, icono: Icono }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-w-0 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                  isActive ? 'text-marca-700' : 'text-stone-500'
                }`
              }
            >
              <Icono className="size-6" />
              {texto}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
