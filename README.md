# Panel de agencia (demo)

Demo de la plataforma interna para Metanoia: overview de clientes, reportes,
presupuestos, simulador y seguimiento, con accesos distintos para admin,
equipo y clientes (incluidas agencias asociadas con white label).

## Correr localmente

```bash
npm install
npm run dev
```

Abrir http://localhost:3000 y elegir un usuario de ejemplo en el login.

## Estado

- Datos de ejemplo en `src/lib/data/seed.ts` (ficticios, con la forma de los
  archivos reales de la agencia).
- Toda lectura pasa por `src/lib/data/queries.ts`, que recorta por permisos.
  Es la capa que después lee de Supabase.
- El login es de demo (cookie). Se reemplaza por Supabase Auth.
- Tipo de cambio desde DolarAPI (oficial venta), con valor de respaldo.
- Lo editable (reportes, presupuestos, escenarios, tareas, borradores de
  campaña) vive en memoria del servidor (`report-store.ts` y `work-store.ts`)
  y se reinicia con el servidor. Con Supabase pasa a tablas.
- Módulos de gestión: Presupuestos, Simulador, Reuniones y tareas, Campañas
  (consultas en `src/lib/data/modules.ts`, proyección en `src/lib/sim.ts`).
- Ficha de cliente en `/clientes/[id]` y Configuración (usuarios, accesos,
  marca de cada agencia y tipo de cambio fijo o automático).

## Variables de entorno

- `ANTHROPIC_API_KEY` (opcional): activa "Redactar con IA" en los reportes.
  Sin ella se usa el texto sugerido armado con los datos.

## Stack

Next.js 15 (App Router) + TypeScript + Tailwind, componentes estilo shadcn/ui,
Recharts. Próximo: Supabase (Postgres + Auth + RLS) y deploy en Vercel.
