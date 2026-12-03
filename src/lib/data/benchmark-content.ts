// Contenido del benchmark de competencia de cada cliente, con la misma
// estructura que el documento que hoy entrega la agencia (Benchmark Ultra Tech,
// Vitatech y Protein Factory, 22/10/2026). En la versión final lo redacta la IA
// a partir de la reunión de Fathom y fuentes públicas, y queda editable como un
// reporte. Salvo el de Grupo Suplementos (copiado del documento real), los
// competidores y precios de los demás clientes son de ejemplo para la demo.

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
  clientBrands: { heading?: string; intro: string; table: DocTable };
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


const barb: BenchmarkDoc = {
  title: "Benchmark de competencia — Barbería del Puerto",
  summary: {
    intro:
      "En Montevideo la barbería se elige por cercanía, por el barbero y por lo fácil que es reservar. Los competidores que más crecen tienen agenda online y muestran su trabajo en Reels; Barbería del Puerto gana en conversaciones por WhatsApp, pero todavía no comunica el servicio de color ni le habla al público de más de 45 años.",
    bullets: [
      { lead: "Reserva", text: "tres de los cinco competidores relevados tienen agenda online con confirmación automática; el cliente depende de WhatsApp manual." },
      { lead: "Prueba social", text: "las barberías con más de 400 reseñas en Google Maps concentran las búsquedas de \"barbería cerca\" en Ciudad Vieja y Centro." },
      { lead: "Contenido", text: "los antes y después en Reels son el formato que más se repite y el que más interacción genera." },
      { lead: "Hueco", text: "nadie comunica coloración ni cuidado de barba para mayores de 45, el público que el dueño quiere sumar." },
    ],
  },
  clientBrands: {
    heading: "Lo que ofrece el cliente",
    intro:
      "Barbería del Puerto tiene un solo local en Ciudad Vieja, a dos cuadras del puerto, y vende sobre todo a oficinistas del Centro y turistas de cruceros. Toma turnos por WhatsApp y por un formulario simple en la web.",
    table: {
      columns: ["Servicio", "Qué se ve publicado", "Dónde se reserva", "Observación"],
      rows: [
        ["Corte clásico y fade", "Fotos en Instagram, sin precio", "WhatsApp y formulario web", "Es el 70% de las conversaciones que llegan por Meta"],
        ["Barba con toalla caliente", "Un Reel de 2025", "WhatsApp", "Buen ticket y poca comunicación"],
        ["Color y cubrir canas (nuevo)", "Sin publicar todavía", "WhatsApp", "Se probó en Reels el 27/11; falta pieza fija"],
        ["Pack corte + barba", "Historia destacada", "WhatsApp", "No figura en la web"],
      ],
    },
  },
  map: {
    intro: "Hay tres grupos: barberías de autor con mucha reputación, cadenas de corte rápido en shoppings y barberías de barrio que compiten por precio.",
    diagram: {
      title: "Las de autor ganan reputación; las cadenas, conveniencia",
      subtitle: "Posición según reseñas, precio y presencia digital, noviembre 2026",
      zones: [
        {
          name: "Barberías de autor",
          brands: [
            { name: "Navaja Fina", note: "620 reseñas · agenda online" },
            { name: "The Barber Club Pocitos", note: "Reels diarios · 2 locales" },
          ],
        },
        {
          name: "Cadenas de corte rápido",
          brands: [
            { name: "Corte Express", note: "Shoppings · sin turno" },
            { name: "Barber Go", note: "App propia · precio fijo" },
          ],
        },
        {
          name: "El cliente",
          highlight: true,
          brands: [{ name: "Barbería del Puerto", note: "Ciudad Vieja · WhatsApp" }],
        },
      ],
      caption: "El cliente tiene la ubicación y el trato; le falta reserva fácil y mostrar el trabajo nuevo.",
    },
    diagramLabel: "mapa de competencia · 3 zonas, 5 barberías",
    lead: "Las barberías de autor lideran en reputación y contenido; las cadenas compiten por rapidez y precio.",
    table: {
      columns: ["Barbería", "Zona", "Fortaleza", "Canales", "Cómo comunica"],
      rows: [
        ["Navaja Fina", "Centro", "Más de 600 reseñas con 4,8 estrellas", "Agenda online, Instagram, Google Maps", "Antes y después, barberos con nombre propio"],
        ["The Barber Club Pocitos", "Pocitos y Punta Carretas", "Dos locales y comunidad en Instagram", "Instagram, agenda online", "Reels diarios, sorteos con marcas de cuidado"],
        ["Corte Express", "Shoppings", "Sin turno, horario extendido", "Locales en shoppings", "Precio fijo y rapidez"],
        ["Barber Go", "Varias zonas", "App con reserva y pago", "App, Meta Ads", "Descuento en la primera reserva"],
      ],
    },
    note: "Reseñas y presencia relevadas en Google Maps e Instagram la semana del 24/11/2026.",
  },
  prices: {
    intro: "El cliente está en la franja media: más caro que las cadenas y más barato que las barberías de autor, con el pack corte + barba como mejor relación precio-valor.",
    table: {
      columns: ["Servicio", "Barbería", "Precio (UYU)", "Fuente"],
      rows: [
        ["Corte", "Barbería del Puerto", "$ 750", "Lista del local"],
        ["Corte + barba", "Barbería del Puerto", "$ 1.100", "Lista del local"],
        ["Corte", "Navaja Fina", "$ 950", "Agenda online"],
        ["Corte + barba", "The Barber Club Pocitos", "$ 1.350", "Instagram"],
        ["Corte", "Corte Express", "$ 590", "Cartel en local"],
        ["Color / cubrir canas", "Navaja Fina", "$ 1.200", "Agenda online"],
      ],
    },
    note: "Precios de noviembre de 2026. Conviene revisarlos antes de armar la oferta de color.",
  },
  communication: {
    intro: "En el rubro manda lo visual: el corte terminado vende más que cualquier promoción, y la reseña de Google es la segunda puerta de entrada.",
    bullets: [
      { lead: "Antes y después en Reels", text: "es el formato que más se repite y el que más comentarios recibe en las cuentas relevadas." },
      { lead: "Barberos con nombre propio", text: "las de autor muestran a cada barbero y la gente reserva con alguien en particular." },
      { lead: "Reseñas en Google Maps", text: "piden la reseña en el local con un QR; ahí se define quién aparece primero en \"barbería cerca\"." },
      { lead: "Primera visita con descuento", text: "las cadenas y la app empujan con 20% en la primera reserva." },
    ],
    regulatory:
      "Para el público de 45 años o más conviene hablar de prolijidad y cuidado, no de ocultar la edad: los anuncios que apuntan a inseguridades físicas suelen ser rechazados por Meta.",
  },
  adsTask: {
    intro: "Abrí cada link, contá los anuncios activos y marcá el estado: la barbería con más anuncios activos es la que hoy compite por el mismo público en Meta.",
    table: {
      columns: ["Barbería", "Web / perfil", "Meta", "Google", "Pauta activa", "Anuncios activos"],
      rows: [
        ["Navaja Fina", "Instagram @navajafina.uy", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["The Barber Club Pocitos", "Instagram @barberclubpocitos", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Corte Express", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Barber Go", "App", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Barbería del Puerto", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
      ],
    },
    note: "En Google, buscá además \"barbería Ciudad Vieja\" y anotá quién aparece pagando arriba del mapa.",
    checklistIntro: "Qué anotar de cada una:",
    checklist: [
      "Si el anuncio lleva a WhatsApp, a agenda online o a Instagram",
      "Si muestran precios o solo el trabajo terminado",
      "Ofertas de primera visita y cuánto descuentan",
      "Si comunican color, barba o servicios para mayores de 45",
    ],
  },
  opportunities: {
    intro: "El cliente ya convierte bien por WhatsApp; la oportunidad es sumar el servicio nuevo y un público que hoy nadie le habla.",
    items: [
      { lead: "Campaña de color para 45+", text: "Reels del servicio con clientes reales de esa edad, a WhatsApp, con mensaje de cuidado y prolijidad." },
      { lead: "Reserva en dos toques", text: "sumar un link de agenda en el anuncio y en la bio para quien no quiere escribir." },
      { lead: "Reseñas en el local", text: "QR en el espejo para pedir la reseña al terminar; mejora la posición en Google Maps sin pagar." },
      { lead: "Turistas de crucero", text: "anuncios en inglés y portugués los días de crucero, con radio de 1 km al puerto." },
      { lead: "Pack corte + barba", text: "comunicarlo con precio: es el diferencial frente a las cadenas y deja mejor ticket." },
    ],
  },
  sources: [
    "Reunión mensual con el dueño, 24/11/2026 (Fathom)",
    "Relevamiento de reseñas en Google Maps, 24 al 26/11/2026",
    "Perfiles de Instagram de cada barbería",
    "Biblioteca de anuncios de Meta",
    "Resultados de la prueba de Reels del servicio de color, 27/11/2026",
  ],
};

const retail: BenchmarkDoc = {
  title: "Benchmark de competencia — ElectroHogar",
  summary: {
    intro:
      "En electro de Córdoba se compite por cuotas sin interés y entrega rápida. Las cadenas nacionales dominan la búsqueda y el catálogo en Meta; ElectroHogar tiene la ventaja de las sucursales en el interior de la provincia, pero hoy invierte la mayor parte en branding y su catálogo no está vendiendo.",
    bullets: [
      { lead: "Cuotas", text: "las cadenas nacionales ofrecen 12 y 18 cuotas sin interés en TV, aire y heladeras; el cliente comunica 6." },
      { lead: "Catálogo", text: "los dos competidores grandes corren anuncios de catálogo todo el año, con precio y cuotas en la placa." },
      { lead: "Retiro en sucursal", text: "es el diferencial que más se busca en el interior: nadie lo comunica en sus anuncios." },
      { lead: "Estacionalidad", text: "diciembre empuja aire acondicionado y ventiladores; enero y febrero, lavarropas y vuelta al cole." },
    ],
  },
  clientBrands: {
    heading: "El cliente y sus líneas",
    intro:
      "ElectroHogar es una cadena cordobesa con 14 sucursales en la capital y el interior de la provincia, e-commerce propio y tienda oficial en Mercado Libre. Divide la inversión entre una cuenta de branding y otra de apoyo a sucursales.",
    table: {
      columns: ["Línea", "Qué se ve publicado", "Dónde se vende", "Observación"],
      rows: [
        ["Climatización", "Aires split y ventiladores, con precio", "Sucursales, web y Mercado Libre", "Es la línea que más crece en diciembre"],
        ["TV y audio", "Smart TV de 32 a 65 pulgadas", "Sucursales y web", "El catálogo de Meta no muestra cuotas"],
        ["Línea blanca", "Heladeras y lavarropas", "Sucursales y web", "Ticket alto; se vende más en sucursal"],
        ["Pequeños electro", "Pava, freidora de aire, cafeteras", "Web y Mercado Libre", "Buen producto gancho para remarketing"],
      ],
    },
  },
  map: {
    intro: "Compiten dos cadenas nacionales, una regional y los marketplaces; el cliente juega fuerte en el interior de Córdoba.",
    diagram: {
      title: "Las nacionales dominan online; el interior es del cliente",
      subtitle: "Posición según presencia en Córdoba y señales públicas, noviembre 2026",
      zones: [
        {
          name: "Cadenas nacionales",
          brands: [
            { name: "MegaHogar", note: "18 cuotas · catálogo todo el año" },
            { name: "Electro Total", note: "Envío en 24 h en capital" },
          ],
        },
        {
          name: "Regionales y marketplaces",
          brands: [
            { name: "Casa Rivera", note: "Cadena del interior" },
            { name: "Mercado Libre", note: "Tiendas oficiales de marcas" },
          ],
        },
        {
          name: "El cliente",
          highlight: true,
          brands: [{ name: "ElectroHogar", note: "14 sucursales · retiro en el día" }],
        },
      ],
      caption: "Las nacionales ganan en financiación; el cliente puede ganar en cercanía y retiro en el día.",
    },
    diagramLabel: "mapa de competencia · 3 zonas, 5 jugadores",
    lead: "Las cadenas nacionales lideran en financiación y catálogo online; el cliente tiene la red de sucursales más grande del interior.",
    table: {
      columns: ["Competidor", "Alcance", "Fortaleza", "Canales", "Cómo comunica"],
      rows: [
        ["MegaHogar", "Nacional", "Hasta 18 cuotas sin interés con bancos", "Locales, web, Meta y Google", "Catálogo con precio y cuotas en la placa"],
        ["Electro Total", "Nacional", "Entrega en 24 h en Córdoba capital", "Web, Google Shopping", "Velocidad de entrega y ofertas flash"],
        ["Casa Rivera", "Interior de Córdoba y Santa Fe", "Crédito propio con DNI", "Locales, Facebook", "Cuotas fijas con crédito de la casa"],
        ["Mercado Libre", "Nacional", "Tiendas oficiales de cada marca", "Marketplace", "Envío full y cuotas"],
      ],
    },
    note: "Presencia y financiación relevadas en las webs y anuncios de cada cadena la semana del 23/11/2026.",
  },
  prices: {
    intro: "En precio de lista el cliente está alineado; la diferencia la hacen las cuotas: con 6 cuotas queda en desventaja frente a 12 y 18.",
    table: {
      columns: ["Producto", "Comercio", "Precio (ARS)", "Fuente"],
      rows: [
        ["Aire split 3.000 frigorías", "ElectroHogar", "$ 899.000 · 6 cuotas sin interés", "Web del cliente"],
        ["Aire split 3.000 frigorías", "MegaHogar", "$ 915.000 · 18 cuotas sin interés", "Web"],
        ["Smart TV 50 pulgadas", "ElectroHogar", "$ 649.000 · 6 cuotas sin interés", "Web del cliente"],
        ["Smart TV 50 pulgadas", "Electro Total", "$ 629.000 · 12 cuotas sin interés", "Web"],
        ["Heladera no frost 400 l", "Casa Rivera", "$ 1.249.000 · 12 cuotas fijas", "Facebook"],
        ["Freidora de aire 5 l", "Mercado Libre", "$ 119.000 · envío full", "Tienda oficial de la marca"],
      ],
    },
    note: "Precios de fines de noviembre de 2026; cambian todas las semanas, sobre todo en Black Friday y Navidad.",
  },
  communication: {
    intro: "El rubro comunica precio y financiación casi siempre en la misma placa; la marca aparece en fechas fuertes y en patrocinios locales.",
    bullets: [
      { lead: "Cuotas en la placa", text: "las cadenas ponen \"18 cuotas sin interés\" más grande que el producto." },
      { lead: "Catálogo con remarketing", text: "persiguen al que miró un aire o una TV con el mismo producto durante semanas." },
      { lead: "Fechas comerciales", text: "Black Friday, Cyber, Navidad y Día del Padre concentran la inversión del año." },
      { lead: "Sorteos en redes", text: "las regionales sortean electro chicos para sumar seguidores; atrae público poco comprador." },
    ],
    regulatory:
      "Toda promoción con cuotas tiene que informar el costo financiero total (CFT) y los bancos adheridos; conviene dejar el texto legal fijo en el catálogo para no frenar la aprobación de los anuncios.",
  },
  adsTask: {
    intro: "Abrí cada link, contá los anuncios activos y marcá el estado: la cadena con más anuncios activos es la que hoy se queda con la subasta en Córdoba.",
    table: {
      columns: ["Competidor", "Web / tienda", "Meta", "Google", "Pauta activa", "Anuncios activos"],
      rows: [
        ["MegaHogar", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Electro Total", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Casa Rivera", "Facebook", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["ElectroHogar", "Web y Mercado Libre", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
      ],
    },
    note: "En Google, buscá \"aire acondicionado Córdoba\" y \"smart tv cuotas\" y anotá quién aparece en Shopping.",
    checklistIntro: "Qué anotar de cada una:",
    checklist: [
      "Cuántas cuotas comunica y con qué bancos",
      "Si usa catálogo dinámico o placas fijas",
      "Si menciona retiro en sucursal o envío en el día",
      "Qué productos repite en las fechas fuertes",
    ],
  },
  opportunities: {
    intro: "El cliente no le va a ganar a las nacionales en financiación; sí puede ganar en cercanía, y tiene que mover inversión de branding a venta.",
    items: [
      { lead: "Catálogo con retiro en el día", text: "agregar \"retiralo hoy en tu sucursal\" a las placas del catálogo, con segmentación por radio a cada local." },
      { lead: "Cuotas en la placa", text: "mostrar las cuotas en el catálogo y negociar 12 cuotas en climatización para diciembre." },
      { lead: "Menos branding, más Pmax y catálogo", text: "pasar parte de la inversión de alcance a catálogo y Pmax en Navidad, como se habló en la reunión del 26/11." },
      { lead: "Climatización ahora", text: "aire y ventiladores con alerta de calor: activar campañas cuando el pronóstico pase los 32 grados." },
      { lead: "Remarketing de ticket alto", text: "a quien miró heladeras o TV, mostrarle financiación y retiro, no el mismo producto en loop." },
      { lead: "Sorteo de verano con filtro", text: "en enero, pedir que sigan la cuenta y elijan sucursal: suma datos útiles en lugar de seguidores sueltos." },
    ],
  },
  sources: [
    "Planificación de diciembre con el cliente, 26/11/2026 (Fathom)",
    "Webs y anuncios de MegaHogar, Electro Total y Casa Rivera, relevados del 23 al 26/11/2026",
    "Tiendas oficiales en Mercado Libre",
    "Biblioteca de anuncios de Meta y Centro de transparencia de Google",
  ],
};

const cafe: BenchmarkDoc = {
  title: "Benchmark de competencia — Café Molino",
  summary: {
    intro:
      "En Rosario el café de especialidad creció rápido y la pelea está en dos frentes: el salón como lugar para quedarse y el delivery de desayunos y meriendas. Café Molino tiene buena carta y convierte bien por mensajes, pero sus fotos están desactualizadas y no aparece en las apps de delivery con promo propia.",
    bullets: [
      { lead: "Foto de producto", text: "los competidores que más crecen renuevan fotos cada temporada; las de Café Molino son del invierno pasado." },
      { lead: "Delivery", text: "en verano el pedido de bebidas frías y desayunos por app sube los días de calor." },
      { lead: "Ubicación", text: "Bv. Oroño y Pichincha concentran la oferta de especialidad y las búsquedas de \"café cerca\"." },
      { lead: "Combo", text: "el desayuno para dos es la promo que más se repite en la competencia." },
    ],
  },
  clientBrands: {
    heading: "Lo que ofrece el cliente",
    intro:
      "Café Molino tiene un local en barrio Pichincha y hace delivery propio por WhatsApp. Lo gestiona Agencia Norte, que pauta para conseguir mensajes de pedido y reservas para grupos.",
    table: {
      columns: ["Línea", "Qué se ve publicado", "Dónde se vende", "Observación"],
      rows: [
        ["Café de especialidad", "Fotos de barra y latte art", "Salón y delivery", "Fotos del invierno; falta la carta de verano"],
        ["Desayunos y meriendas", "Promo de medialunas", "Salón y WhatsApp", "Es lo que más mensajes trae"],
        ["Bebidas frías (verano)", "Sin publicar todavía", "Salón y delivery", "Arranca con la carta de diciembre"],
        ["Pastelería", "Historias destacadas", "Salón", "Sin precio en redes"],
      ],
    },
  },
  map: {
    intro: "Hay cafeterías de especialidad con mucha comunidad, cadenas con delivery fuerte y bares de barrio que compiten por precio.",
    diagram: {
      title: "La especialidad gana comunidad; las cadenas, delivery",
      subtitle: "Posición según presencia en redes y apps de delivery, noviembre 2026",
      zones: [
        {
          name: "Especialidad con comunidad",
          brands: [
            { name: "Bruma Café", note: "3 locales · fotos de autor" },
            { name: "La Esquina del Grano", note: "Tostador propio" },
          ],
        },
        {
          name: "Cadenas con delivery",
          brands: [
            { name: "Tostado & Co.", note: "Top en apps de delivery" },
            { name: "Café Express Rosario", note: "Promo 2x1 fija" },
          ],
        },
        {
          name: "El cliente",
          highlight: true,
          brands: [{ name: "Café Molino", note: "Pichincha · delivery por WhatsApp" }],
        },
      ],
      caption: "El cliente tiene la calidad de la especialidad; le falta foto nueva y presencia en el delivery de verano.",
    },
    diagramLabel: "mapa de competencia · 3 zonas, 5 cafeterías",
    lead: "Las de especialidad lideran en Instagram; las cadenas se quedan con el pedido por app.",
    table: {
      columns: ["Cafetería", "Zona", "Fortaleza", "Canales", "Cómo comunica"],
      rows: [
        ["Bruma Café", "Centro, Pichincha y Fisherton", "Fotos de autor y comunidad fiel", "Instagram, salón", "Lanzamientos de temporada con sesión de fotos"],
        ["La Esquina del Grano", "Bv. Oroño", "Tuesta su propio café", "Instagram, venta de café en grano", "Origen del café y talleres"],
        ["Tostado & Co.", "Varias zonas", "Primeros puestos en apps de delivery", "PedidosYa, Rappi, Meta Ads", "Combos de desayuno con envío gratis"],
        ["Café Express Rosario", "Centro", "Precio bajo", "Salón, Facebook", "2x1 en café con leche todo el día"],
      ],
    },
    note: "Presencia relevada en Instagram, Google Maps y apps de delivery la semana del 18/11/2026.",
  },
  prices: {
    intro: "Café Molino está en la franja de especialidad; el desayuno para dos es donde más se compara y donde conviene tener promo.",
    table: {
      columns: ["Producto", "Cafetería", "Precio (ARS)", "Fuente"],
      rows: [
        ["Flat white", "Café Molino", "$ 4.300", "Carta del local"],
        ["Flat white", "Bruma Café", "$ 4.700", "Carta online"],
        ["Café con leche + 2 medialunas", "Café Express Rosario", "$ 3.900", "Facebook"],
        ["Desayuno para dos", "Tostado & Co.", "$ 14.500 · envío gratis", "App de delivery"],
        ["Desayuno para dos", "Café Molino", "$ 13.800 · envío aparte", "WhatsApp"],
        ["Cold brew 350 ml", "La Esquina del Grano", "$ 5.200", "Instagram"],
      ],
    },
    note: "Precios de noviembre de 2026; revisarlos cuando salga la carta de verano.",
  },
  communication: {
    intro: "En gastronomía vende la foto: el producto bien iluminado y la gente en el salón pesan más que cualquier texto.",
    bullets: [
      { lead: "Lanzamiento de temporada", text: "las de especialidad presentan la carta nueva con sesión de fotos y Reels de preparación." },
      { lead: "Combos con envío gratis", text: "las cadenas empujan desayunos para dos y meriendas en las apps." },
      { lead: "Contenido del barista", text: "videos cortos de preparación y latte art generan guardados y comentarios." },
      { lead: "Días de calor", text: "las bebidas frías se promocionan con el pronóstico: \"hoy 34°, cold brew 2x1\"." },
    ],
    regulatory:
      "Si se comunican opciones sin TACC o veganas, tienen que estar certificadas o aclaradas en la carta; prometer \"apto celíacos\" sin certificación es un riesgo para el local.",
  },
  adsTask: {
    intro: "Abrí cada link, contá los anuncios activos y marcá el estado: la cafetería con más anuncios activos es la que hoy le habla al mismo público en Rosario.",
    table: {
      columns: ["Cafetería", "Web / perfil", "Meta", "Google", "Pauta activa", "Anuncios activos"],
      rows: [
        ["Bruma Café", "Instagram @brumacafe.ros", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["La Esquina del Grano", "Instagram", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Tostado & Co.", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Café Express Rosario", "Facebook", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Café Molino", "Instagram", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
      ],
    },
    note: "En las apps de delivery, anotá también en qué posición aparece cada uno al buscar \"desayuno\" desde Pichincha.",
    checklistIntro: "Qué anotar de cada una:",
    checklist: [
      "Si el anuncio lleva a WhatsApp, a la app de delivery o al perfil",
      "Qué combos o promos repiten y a qué hora pautan",
      "Si usan fotos profesionales o de celular",
      "Si comunican bebidas frías o carta de verano",
    ],
  },
  opportunities: {
    intro: "La carta de verano es la excusa para renovar todo: fotos, promo de delivery y campaña de mensajes.",
    items: [
      { lead: "Sesión de fotos de verano", text: "producir fotos y Reels de la carta nueva antes del 10/12 y usarlas en todas las campañas." },
      { lead: "Promo de delivery para días de calor", text: "bebida fría + pastelería con envío bonificado, activada cuando el pronóstico pase los 30°." },
      { lead: "Desayuno para dos a WhatsApp", text: "igualar la promo de la competencia con envío incluido en un radio de 2 km." },
      { lead: "Barista en Reels", text: "un video por semana de preparación: es contenido barato que la competencia ya usa bien." },
      { lead: "Reservas para grupos", text: "campaña de mensajes para cumpleaños y reuniones en el salón, un hueco que nadie pauta." },
    ],
  },
  sources: [
    "Kickoff de verano con Agencia Norte y el cliente, 20/11/2026 (Fathom)",
    "Perfiles de Instagram y Google Maps de cada cafetería, 18 al 20/11/2026",
    "Apps de delivery, búsqueda desde barrio Pichincha",
    "Biblioteca de anuncios de Meta",
  ],
};

const pila: BenchmarkDoc = {
  title: "Benchmark de competencia — Pilates Sur",
  summary: {
    intro:
      "En La Plata el pilates reformer se llenó de estudios nuevos en los últimos dos años. Los que crecen ofrecen clase de prueba gratis con reserva online y muestran a sus profesoras; Pilates Sur consigue leads baratos, pero muchos no llegan a tomar la clase de prueba.",
    bullets: [
      { lead: "Clase de prueba", text: "cuatro de cinco estudios relevados la ofrecen gratis o bonificada; es la puerta de entrada del rubro." },
      { lead: "Reserva online", text: "los estudios con agenda online confirman la clase al instante; el cliente confirma por mensaje y pierde leads en el camino." },
      { lead: "Grupos reducidos", text: "\"máximo 6 personas por clase\" es el argumento que más se repite." },
      { lead: "Públicos", text: "posparto, mayores de 50 y rehabilitación son nichos que casi nadie comunica." },
    ],
  },
  clientBrands: {
    heading: "Lo que ofrece el cliente",
    intro:
      "Pilates Sur es un estudio de reformer en el centro de La Plata, con 8 equipos y profesoras kinesiólogas. Lo gestiona Agencia Norte, que pauta formularios de clase de prueba en Meta.",
    table: {
      columns: ["Servicio", "Qué se ve publicado", "Dónde se reserva", "Observación"],
      rows: [
        ["Reformer grupal", "Fotos del estudio y horarios", "WhatsApp", "Es lo que más leads trae"],
        ["Clase de prueba", "Formulario en Meta", "Formulario + llamado", "Solo 4 de cada 10 leads llegan a la clase"],
        ["Pilates para mayores de 50", "Sin publicar", "WhatsApp", "Tiene alumnas, no se comunica"],
        ["Sesiones individuales", "Historia destacada", "WhatsApp", "Ticket alto, poca demanda"],
      ],
    },
  },
  map: {
    intro: "Hay estudios boutique de reformer, gimnasios que suman pilates mat y estudios de kinesiología con pilates terapéutico.",
    diagram: {
      title: "Los boutique ganan experiencia; los gimnasios, precio",
      subtitle: "Posición según propuesta y presencia digital, noviembre 2026",
      zones: [
        {
          name: "Estudios boutique de reformer",
          brands: [
            { name: "Reformer Studio City Bell", note: "Reserva online · prueba gratis" },
            { name: "Núcleo Pilates", note: "Profesoras en Reels" },
          ],
        },
        {
          name: "Gimnasios y terapéuticos",
          brands: [
            { name: "FitZone La Plata", note: "Pilates mat en el pase libre" },
            { name: "Kine Movimiento", note: "Pilates con kinesiólogo" },
          ],
        },
        {
          name: "El cliente",
          highlight: true,
          brands: [{ name: "Pilates Sur", note: "Reformer · profesoras kinesiólogas" }],
        },
      ],
      caption: "El cliente une reformer y respaldo de kinesiología; le falta reserva online y comunicar sus nichos.",
    },
    diagramLabel: "mapa de competencia · 3 zonas, 5 estudios",
    lead: "Los estudios boutique lideran en experiencia y reserva fácil; los gimnasios compiten por precio con pilates mat.",
    table: {
      columns: ["Estudio", "Zona", "Fortaleza", "Canales", "Cómo comunica"],
      rows: [
        ["Reformer Studio City Bell", "City Bell", "Reserva online y clase de prueba gratis", "Web con agenda, Instagram, Meta Ads", "Grupos de 6 y comunidad"],
        ["Núcleo Pilates", "Centro", "Profesoras con mucha llegada en redes", "Instagram, WhatsApp", "Reels de clases y testimonios"],
        ["FitZone La Plata", "Varias sedes", "Pilates mat incluido en el pase", "Web, Meta Ads", "Precio del pase libre"],
        ["Kine Movimiento", "Tolosa", "Pilates terapéutico con obra social", "Google, derivación médica", "Rehabilitación y dolor de espalda"],
      ],
    },
    note: "Propuesta y presencia relevadas en webs, Instagram y Google Maps la semana del 23/11/2026.",
  },
  prices: {
    intro: "Pilates Sur está alineado con los boutique; frente a los gimnasios parece caro si no se explica la diferencia entre reformer y mat.",
    table: {
      columns: ["Plan", "Estudio", "Precio (ARS)", "Fuente"],
      rows: [
        ["2 veces por semana", "Pilates Sur", "$ 52.000 / mes", "Lista del estudio"],
        ["3 veces por semana", "Pilates Sur", "$ 68.000 / mes", "Lista del estudio"],
        ["2 veces por semana", "Reformer Studio City Bell", "$ 55.000 / mes", "Web"],
        ["2 veces por semana", "Núcleo Pilates", "$ 49.000 / mes", "Instagram"],
        ["Pase libre con pilates mat", "FitZone La Plata", "$ 38.000 / mes", "Web"],
        ["Clase suelta", "Pilates Sur", "$ 9.500", "Lista del estudio"],
      ],
    },
    note: "Precios de noviembre de 2026; varios estudios ajustan en marzo, conviene revisarlos para la vuelta de vacaciones.",
  },
  communication: {
    intro: "El rubro vende confianza: quién da la clase, cuánta gente hay por turno y que cualquiera puede empezar.",
    bullets: [
      { lead: "Profesoras como cara del estudio", text: "los que más crecen muestran a quién da cada clase y su formación." },
      { lead: "Clase de prueba sin vueltas", text: "reserva online con confirmación al instante y recordatorio por WhatsApp." },
      { lead: "Testimonios", text: "alumnas contando cómo mejoró su espalda o su postura, en Reels cortos." },
      { lead: "Desafíos de temporada", text: "\"30 días de pilates\" en enero para captar a quien vuelve de vacaciones." },
    ],
    regulatory:
      "Al hablar de rehabilitación o dolor conviene no prometer curas: Meta restringe los anuncios con afirmaciones de salud, y el respaldo de las kinesiólogas se puede contar sin prometer resultados.",
  },
  adsTask: {
    intro: "Abrí cada link, contá los anuncios activos y marcá el estado: el estudio con más anuncios activos es el que hoy compite por las mismas alumnas.",
    table: {
      columns: ["Estudio", "Web / perfil", "Meta", "Google", "Pauta activa", "Anuncios activos"],
      rows: [
        ["Reformer Studio City Bell", "Web con agenda", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Núcleo Pilates", "Instagram", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["FitZone La Plata", "Web propia", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Kine Movimiento", "Google Maps", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
        ["Pilates Sur", "Instagram", "Biblioteca de anuncios", "Centro de transparencia", "Por revisar", ""],
      ],
    },
    note: "En Google, buscá \"pilates reformer La Plata\" y anotá quién aparece pagando arriba del mapa.",
    checklistIntro: "Qué anotar de cada uno:",
    checklist: [
      "Si el anuncio usa formulario, WhatsApp o agenda online",
      "Si la clase de prueba es gratis, paga o con descuento",
      "Si muestran a las profesoras o solo el estudio",
      "Si le hablan a algún nicho: posparto, mayores de 50, rehabilitación",
    ],
  },
  opportunities: {
    intro: "El cliente ya consigue leads baratos; la oportunidad está en que más de ellos lleguen a la clase de prueba y en hablarle a nichos que nadie trabaja.",
    items: [
      { lead: "Reserva de la clase de prueba en el momento", text: "llevar el anuncio a una agenda con horarios disponibles en lugar de un formulario que después hay que llamar." },
      { lead: "Recordatorio automático", text: "mensaje de WhatsApp el día anterior y dos horas antes de la clase de prueba." },
      { lead: "Campaña para mayores de 50", text: "con alumnas reales de esa edad y el respaldo de las kinesiólogas, sin prometer curas." },
      { lead: "Profesoras en primer plano", text: "Reels cortos de cada profesora presentando su clase." },
      { lead: "Desafío de enero", text: "plan de 4 semanas para la vuelta de vacaciones, con cupo limitado." },
    ],
  },
  sources: [
    "Llamada de onboarding con la dueña y Agencia Norte, 12/11/2026",
    "Webs, Instagram y Google Maps de cada estudio, relevados del 23 al 27/11/2026",
    "Biblioteca de anuncios de Meta",
    "Leads y asistencia a clases de prueba de noviembre (planilla del estudio)",
  ],
};

const byClient: Record<string, BenchmarkDoc> = { supl, barb, retail, cafe, pila };

/** Benchmark de cada cliente. Un cliente sin benchmark cargado ve una plantilla vacía con su nombre, nunca el de otro cliente. */
export function getBenchmarkDoc(clientId: string, clientName: string): BenchmarkDoc {
  return byClient[clientId] ?? emptyDoc(clientName);
}

function emptyDoc(clientName: string): BenchmarkDoc {
  const pending = "Pendiente: se completa con la reunión de Fathom y el relevamiento de la competencia.";
  const table = (columns: string[]): DocTable => ({ columns, rows: [] });
  return {
    title: `Benchmark de competencia — ${clientName}`,
    summary: { intro: pending, bullets: [] },
    clientBrands: { intro: pending, table: table(["Marca", "Qué se ve publicado", "Dónde se vende", "Observación"]) },
    map: {
      intro: pending,
      diagram: { title: "Mapa de competencia", subtitle: "Sin relevar todavía", zones: [{ name: clientName, highlight: true, brands: [] }], caption: "" },
      diagramLabel: "mapa de competencia · sin relevar",
      lead: "",
      table: table(["Competidor", "Origen", "Fortaleza", "Canales", "Cómo comunica"]),
      note: "",
    },
    prices: { intro: pending, table: table(["Producto", "Marca", "Precio", "Fuente"]), note: "" },
    communication: { intro: pending, bullets: [], regulatory: "" },
    adsTask: { intro: pending, table: table(["Marca", "Web / tienda", "Meta", "Google", "Pauta activa", "Anuncios activos"]), note: "", checklistIntro: "", checklist: [] },
    opportunities: { intro: pending, items: [] },
    sources: [],
  };
}
