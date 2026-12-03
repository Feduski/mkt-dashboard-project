import "./doc.css";
import type { DocTable, LeadItem } from "@/lib/data/benchmark-content";

const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "22 oct 2026" */
export function docDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${months[m - 1]} ${y}`;
}

/** Título, fecha y autor, como abre cada entrega. */
export function DocHeader({ title, date, author }: { title: string; date: string; author: string }) {
  return (
    <header>
      <h1>{title}</h1>
      <div className="doc-meta">
        <span className="doc-chip">{docDate(date)}</span>
        <span>·</span>
        <span className="doc-chip">@{author.split(" ")[0].toUpperCase()}</span>
      </div>
    </header>
  );
}

export function Leads({ items, ordered }: { items: LeadItem[]; ordered?: boolean }) {
  const lis = items.map((b) => (
    <li key={b.lead}>
      <b>{b.lead}:</b> {b.text}
    </li>
  ));
  return ordered ? <ol>{lis}</ol> : <ul>{lis}</ul>;
}

export function Table({ t, numeric = [], status }: { t: DocTable; numeric?: number[]; status?: number }) {
  return (
    <table>
      <thead>
        <tr>
          {t.columns.map((c, i) => (
            <th key={c} className={numeric.includes(i) ? "num" : undefined}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {t.rows.map((r, ri) => (
          <tr key={ri}>
            {r.map((cell, i) => (
              <td key={i} className={numeric.includes(i) ? "num" : undefined}>
                {i === status && cell ? <span className="doc-status">{cell}</span> : cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
