// Contenido del benchmark de competencia, con la misma estructura que el
// documento que hoy entrega la agencia (Benchmark Ultra Tech, Vitatech y
// Protein Factory, 22/10/2026). En la versión final lo redacta la IA a partir
// de la reunión de Fathom y fuentes públicas, y queda editable como un reporte.

export interface LeadItem {
  lead: string;
  text: string;
}

export interface DocTable {
  columns: string[];
  rows: string[][];
}

export interface BenchmarkDoc {
  title: string;
  summary: { intro: string; bullets: LeadItem[] };
  clientBrands: { intro: string; table: DocTable };
  map: {
    intro: string;
    diagram: { title: string; subtitle: string; zones: { name: string; highlight?: boolean; brands: { name: string; note: string }[] }[]; caption: string };
    diagramLabel: string;
    lead: string;
    table: DocTable;
    note: string;
  };
  prices: { intro: string; table: DocTable; note: string };
  communication: { intro: string; bullets: LeadItem[]; regulatory: string };
  adsTask: { intro: string; table: DocTable; note: string; checklistIntro: string; checklist: string[] };
  opportunities: { intro: string; items: LeadItem[] };
  sources: string[];
}

const supl: BenchmarkDoc = {
  title: "Benchmark de competencia — Ultra Tech, Vitatech y Protein Factory",
  summary: {
    intro:
      "Las tres marcas compiten contra tres nacionales que dominan el rubro —ENA, Star Nutrition y Gentech—, fuertes en Mercado Libre, influencers y respaldo deportivo. La oportunidad para Ultra Tech, Vitatech y Protein Factory está en su canal propio: hoy pautan sin estructura y sus e-commerce no están conectados a Meta.",
    bullets: [
      { lead: "Volumen", text: "los líderes venden por Mercado Libre con productos de más de 50.000 unidades vendidas." },
      { lead: "Confianza", text: "la recomendación de entrenadores, influencers y conocidos explica más del 30% del consumo." },
      { lead: "Respaldo", text: "Gentech es proveedor oficial de la AFA desde 2018 y lo usa como eje de comunicación." },
      { lead: "Precio de entrada", text: "la creatina es el producto gancho del mercado, desde unos $25.000." },
    ],
  },
  clientBrands: {
    intro:
      "Ultra Tech es la única de las tres con presencia pública fuerte: está en Farmacity y tiene tienda oficial en Mercado Libre. Las tres venden por su propio e-commerce en WordPress, migrado hace unos tres meses, y la empresa vende al por mayor.",
    table: {
      columns: ["Marca", "Qué se ve publicado", "Dónde se vende", "Observación"],
      rows: [
        ["Ultra Tech", "Whey (Ultra Whey Pro 454 g y 1 kg, Whey Nitro NO2), sobres de 25 g, barras proteicas (también sin azúcar)", "Farmacity, Mercado Libre, e-commerce propio", "La whey de 1 kg figuraba sin stock en Farmacity el 22/10"],
        ["Vitatech", "En Mercado Libre aparecen cápsulas con ese nombre (melena de león, NAD + resveratrol)", "E-commerce propio", "Confirmar si es la misma marca y su línea de proteínas"],
        ["Protein Factory", "Sin resultados públicos indexados", "E-commerce propio", "Marca nueva en digital: pauta parte de cero"],
        ["suplementos.com", "Cadena minorista multimarca, con locales físicos", "Locales y e-commerce", "No se asocia públicamente a las marcas propias"],
      ],
    },
  },
  map: {
    intro: "Tres marcas nacionales concentran la conversación; las importadas juegan en el segmento premium.",
    diagram: {
      title: "Tres nacionales lideran; el cliente juega desde su canal propio",
      subtitle: "Posición según presencia y señales públicas, octubre 2026",
      zones: [
        {
          name: "Líderes nacionales",
          brands: [
            { name: "Gentech", note: "Proveedor oficial AFA" },
            { name: "ENA Sport", note: "Whey y creatina +50.000 ML" },
            { name: "Star Nutrition", note: "Creatina desde $25.200" },
          ],
        },
        {
          name: "Premium importadas",
          brands: [
            { name: "Optimum Nutrition", note: "Premium internacional" },
            { name: "Universal Nutrition", note: "Premium internacional" },
          ],
        },
        {
          name: "Marcas del cliente",
          highlight: true,
          brands: [
            { name: "Ultra Tech", note: "Farmacity + Mercado Libre" },
            { name: "Vitatech", note: "Web propia · a confirmar" },
            { name: "Protein Factory", note: "Web propia · desde cero" },
          ],
        },
      ],
      caption: "Los líderes venden por Mercado Libre y recomendación; la web propia con catálogo es el hueco.",
    },
    diagramLabel: "mapa de competencia · 3 zonas, 8 marcas",
    lead: "Los líderes nacionales concentran ventas y recomendación; las marcas del cliente compiten desde su web propia.",
    table: {
      columns: ["Marca", "Origen", "Fortaleza", "Canales", "Cómo comunica"],
      rows: [
        ["Gentech", "Nacional, desde 1998", "Más de 80 productos propios; dice que 8 de cada 10 barras vendidas son su Iron Bar", "Farmacias, casas de deportes, dietéticas, supermercados y online", "Proveedor oficial de la AFA desde 2018; videos de jugadores en Instagram"],
        ["ENA Sport", "Nacional", "Creatina y whey con más de 50.000 unidades vendidas en Mercado Libre", "Mercado Libre, gimnasios, e-commerce", "Influencers y precio competitivo"],
        ["Star Nutrition", "Nacional", "Creatinas con más de 50.000 vendidas; la más barata del ranking", "Tienda oficial en Mercado Libre, gimnasios", "Combos y envío gratis"],
        ["Optimum Nutrition", "Importada", "Marca premium de referencia", "Tiendas especializadas, e-commerce", "Respaldo internacional"],
        ["Universal Nutrition", "Importada", "Marca premium de referencia", "Tiendas especializadas, e-commerce", "Respaldo internacional"],
      ],
    },
    note: "Ventas y rankings de ENA y Star: Mejores Compras. Marcas líderes: Economía Sustentable.",
  },
  prices: {
    intro: "La whey de 1 kg de Ultra Tech en cuotas queda por encima de la whey de 2 lb de ENA; la creatina es la puerta de entrada barata del mercado.",
    table: {
      columns: ["Producto", "Marca", "Precio (ARS)", "Fuente"],
      rows: [
        ["Whey Protein 1 kg", "Ultra Tech", "6 cuotas de $21.400 (≈ $128.400)", "Farmacity"],
        ["Whey Protein True Made 2 lb (≈ 907 g)", "ENA Sport", "$97.000", "Mejores Compras"],
        ["Creatina Ultramicronized 500 g", "Star Nutrition", "$48.950", "Mejores Compras"],
        ["Creatina micronizada 300 g", "ENA Sport", "$29.394", "Mejores Compras"],
        ["Creatina 300 g", "Star Nutrition", "$25.200", "Mejores Compras"],
      ],
    },
    note: "Precios publicados en octubre de 2026; cambian seguido y conviene revisarlos antes de definir ofertas.",
  },
  communication: {
    intro: "El rubro vende por recomendación: influencers, entrenadores y figuras del deporte pesan más que el anuncio institucional.",
    bullets: [
      { lead: "Influencers con código de descuento", text: "cientos de cuentas fitness en Instagram promocionan suplementos con cupones (iProfesional)." },
      { lead: "Entrenadores como prescriptores", text: "según un estudio de Nutrición de la UBA en el AMBA, entrenadores, medios, influencers, conocidos y la autorrecomendación explican más del 30% del consumo." },
      { lead: "Respaldo deportivo", text: "Gentech muestra a jugadores de la Selección consumiendo sus barras en el vestuario." },
      { lead: "Volumen en Mercado Libre", text: "ENA y Star empujan creatinas y whey con combos y envío gratis." },
      { lead: "Categoría en alza", text: "los pre-entrenos están entre los segmentos que más crecen." },
    ],
    regulatory:
      "El marco regulatorio limita los mensajes: los suplementos se tratan como alimentos (artículo 1381 del Código Alimentario), necesitan RNPA y no conviene prometer resultados de rendimiento en los anuncios.",
  },
  adsTask: {
    intro: "Abrí cada link, contá los anuncios activos y marcá el estado: la marca con más anuncios activos es la que lidera en publicidad hoy.",
    table: {
      columns: ["Marca", "Web / tienda", "Meta", "Google", "Pauta activa", "Anuncios activos"],
      rows: [
        ["Gentech", "Instagram @gentecharg", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["ENA Sport", "enasport.com", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Star Nutrition", "Tienda en Mercado Libre", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Optimum Nutrition", "optimumnutrition.com", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Universal Nutrition", "universalnutrition.com", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Ultra Tech", "Tienda en Mercado Libre", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Vitatech", "", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Protein Factory", "", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
      ],
    },
    note: "En Google, donde el link no trae la marca, buscala por nombre en el Centro de transparencia.",
    checklistIntro: "Qué anotar de cada una:",
    checklist: [
      "Formatos que usa: video, carrusel, catálogo o imagen",
      "Ofertas y cupones que repite",
      "Fecha de inicio de los anuncios más viejos: los que siguen activos hace meses suelen ser los que funcionan",
      "Si trabaja con influencers o anuncios de colaboración",
    ],
  },
  opportunities: {
    intro: "El camino es combinar lo que hace funcionar a los líderes con lo que ellos no explotan: el canal propio con catálogo y remarketing.",
    items: [
      { lead: "Llevar la venta al e-commerce propio", text: "con píxel y catálogo dinámico, recuperar a quien visitó la web y no compró, con mejor margen que Mercado Libre." },
      { lead: "Creadores y entrenadores con anuncios de colaboración", text: "activar códigos por marca y pautar sus piezas como anuncios de partnership, medibles con UTM." },
      { lead: "Un rol claro por marca", text: "definir con el cliente qué público y qué producto lidera cada una, para que no compitan entre sí en la misma subasta." },
      { lead: "Producto gancho", text: "usar whey o creatina con combos y envío gratis como puerta de entrada, como hacen ENA y Star." },
      { lead: "Contenido educativo", text: "cómo y cuándo tomar cada producto, sin prometer rendimiento, alineado con la regulación." },
      { lead: "Calendario comercial", text: "Cyber, Black Friday y Navidad ahora; baja en enero–febrero y reactivación en marzo." },
    ],
  },
  sources: [
    "Reunión con Estefanía y Jazmín, 21/10/2026 (Fathom)",
    "Economía Sustentable — Boom de suplementos deportivos (01/07/2026)",
    "iProfesional — Los riesgos de los suplementos deportivos (01/07/2026)",
    "Forbes Argentina — Cómo es Gentech (19/09/2021)",
    "Mundo Albiceleste — Gentech y la Selección (31/01/2025)",
    "Mejores Compras — Suplementos deportivos 2026",
    "Farmacity — Ultra Tech Whey 1 kg",
  ],
};

const byClient: Record<string, BenchmarkDoc> = { supl };

/** Benchmark del cliente. Mientras no se generen con IA, solo hay uno cargado. */
export function getBenchmarkDoc(clientId: string, clientName: string): BenchmarkDoc {
  return byClient[clientId] ?? { ...supl, title: `Benchmark de competencia — ${clientName}` };
}
