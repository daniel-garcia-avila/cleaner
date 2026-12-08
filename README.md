# CLEANER

App web para gestionar un catálogo de casas, programar limpiezas y alquileres, y
llevar el reparto de dinero entre la empresa, las limpiadoras subcontratadas y los
propietarios. Funciona en el móvil y en el ordenador.

## Qué hace (versión 1)

| Pantalla | Para qué sirve |
|---|---|
| **Inicio** | Beneficio del mes, lo que te deben y lo que debes, servicios por marcar como hechos y próximos 7 días |
| **Servicios** | Limpiezas y alquileres por mes, con filtros. Alta, edición, duplicado y borrado |
| **Casas** | Catálogo con dirección, propietario, características, notas e historial de servicios |
| **Inventario** | Productos de limpieza, material y consumibles: reserva, % del envase abierto, mínimo y aviso de «Reponer». Ajustes rápidos desde la lista (−1, +1, abrir envase nuevo, barra de %) |
| **Cobros y pagos** | Qué te deben los clientes y qué debes a cada limpiadora y propietario. Se marca pagado de uno en uno o por persona |
| **Resumen mensual** | Beneficio, facturación, reparto por limpiadora, por propietario y por casa |
| **Limpiadoras** | Fichas con teléfono y % habitual; muestra cuánto le debes |
| **Propietarios** | Fichas de contacto y sus casas |
| **Tipos de servicio** | Tus cuotas: precio y % por defecto |
| **Apariencia** | Modo claro, oscuro o automático (según el sistema). Menú lateral o «Más» |

### Cómo se calcula el dinero

- **Limpieza**: `precio × % empresa` es el beneficio; el resto es de la limpiadora.
  Los dos % están enlazados (siempre suman 100) y se pueden cambiar en cada servicio.
- **Alquiler**: la empresa cobra una comisión. `precio × % comisión` es el beneficio;
  el resto es del propietario. No hay limpiadora.
- Los importes los calcula la propia base de datos (columnas generadas), así no hay
  descuadres por redondeo.
- Los totales cuentan solo servicios marcados como **Realizados**. Los cancelados no cuentan.

## Tecnología

- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS 4 + React Router
- **Backend**: [Supabase](https://supabase.com) (Postgres + login). No hay servidor propio.
- **Hosting**: Vercel (o cualquier hosting de webs estáticas)
- **Modo oscuro**: los colores se definen en `src/index.css`. Usa `bg-superficie` (no `bg-white`) y `bg-acento` para que las pantallas nuevas funcionen en oscuro sin más cambios.

```
cleaner/
├── supabase/migrations/   Esquema de la base de datos, seguridad y datos iniciales
├── public/                Icono
├── src/
│   ├── lib/               Conexión a Supabase, API, tipos, formato (€, fechas), validación
│   ├── components/        Componentes de interfaz y la estructura de pantallas
│   └── pages/             Una carpeta por sección (casas, servicios, pagos…)
├── .env.example           Variables de entorno necesarias
└── vercel.json            Configuración de despliegue
```

## Instalación local

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local     # y rellena los dos valores (ver abajo)
npm run dev                    # abre http://localhost:3000
```

Otros comandos: `npm run build` (compila y comprueba tipos), `npm run preview`
(sirve la versión compilada), `npm run typecheck`.

## Variables de entorno

| Variable | Dónde se encuentra |
|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → *Publishable key* (`sb_publishable_…`) |

La clave *publishable* es pública por diseño: acaba dentro de la web y cualquiera
puede verla. La seguridad la dan las políticas RLS de la base de datos. **Nunca**
pongas en el frontend la clave `service_role` / *secret*.

## Base de datos

El proyecto de Supabase de producción ya está creado (región UE, París) con las
migraciones aplicadas. Si alguna vez necesitas recrearlo en otro proyecto:

1. Crea un proyecto en Supabase (elige una región de la UE).
2. En **SQL Editor**, ejecuta en orden los archivos de `supabase/migrations/`.
   (O con la CLI: `supabase link --project-ref TU_REF && supabase db push`.)
3. Pon la URL y la clave publishable en `.env.local` y en Vercel.

### Primer acceso: crear tu cuenta

La primera vez que abres la app sin que exista ninguna cuenta, verás **Crear cuenta**.
El primer usuario que se registra se convierte en administrador y, a partir de ahí,
la base de datos **rechaza cualquier registro nuevo**. Hazlo nada más publicar la app.

Supabase envía un email de confirmación. Abre el enlace (aunque te lleve a una página
que no carga, la cuenta queda confirmada) y luego inicia sesión en la app.
Para que el enlace te lleve a la app, en Supabase → Authentication → URL Configuration
pon como **Site URL** la dirección de tu app en Vercel.

Recomendado además: Supabase → Authentication → Sign In / Providers → desactiva
**Allow new users to sign up** cuando ya tengas tu cuenta.

## Despliegue en Vercel

Con el repositorio en GitHub:

1. Vercel → *Add New Project* → importa el repositorio (framework: **Vite**, se detecta solo).
2. Añade las dos variables de entorno de arriba.
3. *Deploy*. Cada `git push` a `main` vuelve a publicar automáticamente.

`vercel.json` ya incluye la regla para que las rutas (`/casas/…`) funcionen al
recargar y unas cabeceras de seguridad básicas.

## Seguridad

- **Row Level Security** en todas las tablas: solo el usuario administrador puede
  leer o escribir. Sin sesión, la API devuelve *permiso denegado*.
- Un solo usuario: el registro se bloquea en la base de datos tras crear el primero.
- Las funciones internas están en un esquema privado que la API no expone. La única
  función pública (`hay_administrador`) solo devuelve sí/no.
- La app no se indexa en buscadores (`noindex`).
- Datos personales (propietarios, limpiadoras): la base de datos está en la UE.
  Guarda solo lo necesario (RGPD).
- **No guardes** códigos de alarma ni de cajas de llaves en las notas.
- Copias de seguridad: el plan gratuito de Supabase no incluye copias descargables
  de días anteriores. Exporta los datos de vez en cuando (Table Editor → Export CSV)
  o sube al plan Pro si los datos son críticos.
- CLEANER es una herramienta de gestión, **no un programa de facturación**: las
  facturas oficiales deben salir de tu software de facturación o tu gestoría.

## Mejoras sugeridas para la versión 2

1. **Calendario visual** (vista semana/mes) y sincronización con Google Calendar.
2. **Importar reservas de Airbnb/Booking** por iCal y crear la limpieza de salida automáticamente.
3. **Avisos a limpiadoras** por WhatsApp o email con sus servicios de la semana.
4. **Liquidaciones en PDF** mensuales para cada propietario y cada limpiadora.
5. **Exportar a CSV/Excel** para la gestoría.
6. **Gastos y materiales** por servicio, para ver el beneficio real.
7. **Limpiezas recurrentes** (cada lunes, cada 15 días…) en lugar de duplicar.
8. **Checklist con fotos** del antes y el después.
10. **Historial de inventario**: registro de entradas/salidas y consumo de material por servicio (coste real de cada limpieza).
11. **Lista de la compra** generada a partir de lo que está «por reponer».
9. Instalar como app en el móvil (PWA) y funcionamiento sin conexión.
