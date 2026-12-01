// Benchmark de competencia de ejemplo, con la estructura del que hoy arma la
// agencia a partir de una reunión de Fathom y fuentes públicas. En la versión
// final se genera con IA y queda editable como los reportes.

const competitors = [
  { brand: "Gentech", origin: "Nacional", strength: "Más de 80 productos propios", channels: "Farmacias, deportes, supermercados y online", comms: "Respaldo deportivo y videos con jugadores" },
  { brand: "ENA Sport", origin: "Nacional", strength: "Creatina y whey con alto volumen en Mercado Libre", channels: "Mercado Libre, gimnasios, e-commerce", comms: "Influencers y precio competitivo" },
  { brand: "Star Nutrition", origin: "Nacional", strength: "La creatina más barata del ranking", channels: "Tienda oficial en Mercado Libre, gimnasios", comms: "Combos y envío gratis" },
  { brand: "Optimum Nutrition", origin: "Importada", strength: "Marca premium de referencia", channels: "Tiendas especializadas, e-commerce", comms: "Respaldo internacional" },
];

const opportunities = [
  "Llevar la venta al e-commerce propio con píxel y catálogo dinámico, con mejor margen que Mercado Libre.",
  "Creadores y entrenadores con anuncios de colaboración y códigos por marca, medibles con UTM.",
  "Un rol claro por marca para que no compitan entre sí en la misma subasta.",
  "Producto gancho (creatina o whey) con combos y envío gratis como puerta de entrada.",
  "Contenido educativo sobre cómo y cuándo tomar cada producto, sin prometer rendimiento.",
];

export function BenchmarkView({ client }: { client: string }) {
  return (
    <article className="space-y-5">
      <header className="rounded-xl bg-sidebar p-6 text-white print:rounded-none">
        <div className="text-xs tracking-wide text-sidebar-muted uppercase">Benchmark de competencia</div>
        <h1 className="mt-1 text-2xl font-semibold">{client}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-snug">
          Tres marcas nacionales dominan el rubro desde Mercado Libre, influencers y respaldo deportivo. La oportunidad está en el canal propio: hoy se pauta sin estructura y el e-commerce no está conectado a Meta.
        </p>
      </header>
      <section className="rounded-xl border bg-card">
        <h2 className="px-5 pt-5 text-sm font-semibold">Mapa de competencia</h2>
        <div className="overflow-x-auto">
          <table className="mt-3 w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Marca</th>
                <th className="px-3 py-2 font-medium">Origen</th>
                <th className="px-3 py-2 font-medium">Fortaleza</th>
                <th className="px-3 py-2 font-medium">Canales</th>
                <th className="px-5 py-2 font-medium">Cómo comunica</th>
              </tr>
            </thead>
            <tbody>
              {competitors.map((c) => (
                <tr key={c.brand} className="border-b last:border-0 align-top">
                  <td className="px-5 py-2.5 font-medium">{c.brand}</td>
                  <td className="px-3 py-2.5">{c.origin}</td>
                  <td className="px-3 py-2.5">{c.strength}</td>
                  <td className="px-3 py-2.5">{c.channels}</td>
                  <td className="px-5 py-2.5">{c.comms}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">Oportunidades para Meta Ads</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          {opportunities.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      </section>
    </article>
  );
}
