import type { BenchmarkDoc } from "@/lib/data/benchmark-content";
import { DocHeader, Leads, Table } from "./parts";

/** Benchmark de competencia con la estructura del documento que entrega la agencia. */
export function BenchmarkDocument({ doc, date, author }: { doc: BenchmarkDoc; date: string; author: string }) {
  const m = doc.map;
  return (
    <article className="doc">
      <DocHeader title={doc.title} date={date} author={author} />

      <h2>Resumen</h2>
      <p>{doc.summary.intro}</p>
      <Leads items={doc.summary.bullets} />

      <h2>{doc.clientBrands.heading ?? "Las marcas del cliente"}</h2>
      <p>{doc.clientBrands.intro}</p>
      <Table t={doc.clientBrands.table} />

      <h2>Mapa de competencia</h2>
      <p>{m.intro}</p>
      <figure className="doc-figure">
        <div className="doc-figure-title">{m.diagram.title}</div>
        <div className="doc-figure-sub">{m.diagram.subtitle}</div>
        <div className="doc-zones">
          {m.diagram.zones.map((z) => (
            <div key={z.name} className={z.highlight ? "doc-zone hl" : "doc-zone"}>
              <div className="doc-zone-name">{z.name}</div>
              {z.brands.map((b) => (
                <div key={b.name} className="doc-brand">
                  <b>{b.name}</b>
                  <span>{b.note}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <figcaption className="doc-figure-caption">{m.diagram.caption}</figcaption>
      </figure>
      <div className="doc-label">{m.diagramLabel}</div>
      <p>{m.lead}</p>
      <Table t={m.table} />
      <p className="doc-note">{m.note}</p>

      <h2>Precios de referencia</h2>
      <p>{doc.prices.intro}</p>
      <Table t={doc.prices.table} />
      <p>{doc.prices.note}</p>

      <h2>Qué hace la competencia en comunicación</h2>
      <p>{doc.communication.intro}</p>
      <Leads items={doc.communication.bullets} />
      {doc.communication.regulatory && <p>{doc.communication.regulatory}</p>}

      <h2>Tarea: quién está pautando hoy</h2>
      <p>{doc.adsTask.intro}</p>
      <Table t={doc.adsTask.table} status={4} />
      <p>{doc.adsTask.note}</p>
      <p>{doc.adsTask.checklistIntro}</p>
      <ul className="doc-check">
        {doc.adsTask.checklist.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <h2>Oportunidades para Meta Ads</h2>
      <p>{doc.opportunities.intro}</p>
      <Leads items={doc.opportunities.items} ordered />

      <h2>Fuentes</h2>
      <ul>
        {doc.sources.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </article>
  );
}
