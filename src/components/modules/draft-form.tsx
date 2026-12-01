"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import type { CampaignDraft, Currency } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Options {
  clients: { id: string; name: string }[];
  brands: { id: string; clientId: string; name: string; prefix: string }[];
  accounts: { id: string; brandId: string; name: string; platform: "meta" | "google"; currency: Currency }[];
}

const FORMATS = [
  { id: "DPA", label: "Catálogo dinámico" },
  { id: "PRO", label: "Producto" },
  { id: "RMKT", label: "Remarketing" },
  { id: "AS", label: "Alcance / awareness" },
  { id: "WA", label: "WhatsApp" },
  { id: "LD", label: "Formulario de leads" },
  { id: "SOR", label: "Sorteo" },
  { id: "COO", label: "Acción conjunta" },
];

const field = "mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";
const area = "mt-1 w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring";

export function DraftForm({ options, draft, action, cancelHref }: { options: Options; draft?: CampaignDraft; action: (fd: FormData) => void; cancelHref: string }) {
  const firstClient = draft?.clientId ?? (options.clients.length === 1 ? options.clients[0].id : options.clients[0]?.id ?? "");
  const [clientId, setClientId] = useState(firstClient);
  const brands = options.brands.filter((b) => b.clientId === clientId);
  const [brandId, setBrandId] = useState(draft?.brandId ?? brands[0]?.id ?? "");
  const accs = options.accounts.filter((a) => a.brandId === brandId);
  const [accountId, setAccountId] = useState(draft?.accountId ?? accs[0]?.id ?? "");
  const [type, setType] = useState(draft?.type ?? "PF");
  const [mode, setMode] = useState(draft?.mode ?? "AON");
  const [format, setFormat] = useState(draft?.format ?? "PRO");
  const [label, setLabel] = useState(draft?.label ?? "");
  const [daily, setDaily] = useState(draft?.dailyBudget ? String(draft.dailyBudget) : "");
  const [start, setStart] = useState(draft?.start ?? "2026-12-01");
  const [end, setEnd] = useState(draft?.end ?? "");

  const account = options.accounts.find((a) => a.id === accountId);
  const brand = options.brands.find((b) => b.id === brandId);
  const name = [brand?.prefix, account?.platform === "google" ? "GG" : null, type, format.toUpperCase() || "…", label.replace(/\s+/g, "") || "Nombre"]
    .filter(Boolean)
    .join("_");
  const days = end && start ? Math.round((Date.parse(end) - Date.parse(start)) / 864e5) + 1 : 0;
  const total = days > 0 && Number(daily) > 0 ? Number(daily) * days : 0;

  const pickClient = (id: string) => {
    setClientId(id);
    const b = options.brands.find((x) => x.clientId === id);
    setBrandId(b?.id ?? "");
    setAccountId(options.accounts.find((a) => a.brandId === b?.id)?.id ?? "");
  };
  const pickBrand = (id: string) => {
    setBrandId(id);
    setAccountId(options.accounts.find((a) => a.brandId === id)?.id ?? "");
  };

  return (
    <form action={action} className="rounded-xl border-2 border-primary/30 bg-card p-5 shadow-xs">
      <input type="hidden" name="id" value={draft?.id ?? ""} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{draft ? "Editar campaña" : "Nueva campaña"}</h2>
          <p className="text-xs text-muted-foreground">Plantilla de la agencia. El nombre se arma solo con la nomenclatura.</p>
        </div>
        <div className="rounded-lg bg-muted px-3 py-2 text-right">
          <div className="text-[11px] text-muted-foreground">Nombre de la campaña</div>
          <div className="font-mono text-sm font-semibold">{name}</div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="text-xs font-medium">Cliente</span>
          <select value={clientId} onChange={(e) => pickClient(e.target.value)} className={field}>
            {options.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="text-xs font-medium">Marca</span>
          <select value={brandId} onChange={(e) => pickBrand(e.target.value)} className={field}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="text-xs font-medium">Cuenta publicitaria</span>
          <select name="accountId" value={accountId} onChange={(e) => setAccountId(e.target.value)} className={field}>
            {accs.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.currency})
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="text-xs font-medium">Tipo</legend>
          <div className="mt-1 grid grid-cols-2 gap-1 rounded-md border p-1">
            {(["PF", "BR"] as const).map((t) => (
              <label key={t} className={cn("cursor-pointer rounded px-2 py-1 text-center text-sm", type === t ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                {t === "PF" ? "Performance" : "Branding"}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-xs font-medium">Duración</legend>
          <div className="mt-1 grid grid-cols-2 gap-1 rounded-md border p-1">
            {(["AON", "TC"] as const).map((t) => (
              <label key={t} className={cn("cursor-pointer rounded px-2 py-1 text-center text-sm", mode === t ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                <input type="radio" name="mode" value={t} checked={mode === t} onChange={() => setMode(t)} className="sr-only" />
                {t === "AON" ? "Always on" : "Táctica"}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span className="text-xs font-medium">Formato (sigla)</span>
          <input name="format" list="formatos" value={format} onChange={(e) => setFormat(e.target.value.toUpperCase())} className={cn(field, "font-mono uppercase")} />
          <datalist id="formatos">
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </datalist>
        </label>
        <label>
          <span className="text-xs font-medium">Nombre corto</span>
          <input name="label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ej.: Navidad" required className={field} />
        </label>

        <label className="sm:col-span-2">
          <span className="text-xs font-medium">Objetivo</span>
          <input name="objective" defaultValue={draft?.objective ?? ""} placeholder="Ej.: Ventas por catálogo" className={field} />
        </label>
        <label>
          <span className="text-xs font-medium">Presupuesto diario ({account?.currency === "USD" ? "US$" : "$"})</span>
          <input name="dailyBudget" type="number" min={0} step="any" value={daily} onChange={(e) => setDaily(e.target.value)} className={cn(field, "tabular-nums")} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="text-xs font-medium">Inicio</span>
            <input name="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} className={field} />
          </label>
          <label>
            <span className="text-xs font-medium">Fin</span>
            <input name="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={field} />
          </label>
        </div>

        <label className="sm:col-span-2">
          <span className="text-xs font-medium">Público</span>
          <textarea name="audience" rows={2} defaultValue={draft?.audience ?? ""} placeholder="Ubicación, edad, intereses, exclusiones" className={area} />
        </label>
        <label className="sm:col-span-2">
          <span className="text-xs font-medium">Creativos</span>
          <textarea name="creatives" rows={2} defaultValue={draft?.creatives ?? ""} placeholder="Qué piezas lleva y de dónde salen" className={area} />
        </label>
        <label className="sm:col-span-2 lg:col-span-4">
          <span className="text-xs font-medium">Notas</span>
          <textarea name="notes" rows={2} defaultValue={draft?.notes ?? ""} className={area} />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {total > 0 && account ? `${days} días · ${money(total, account.currency)} en total` : mode === "AON" ? "Always on: sin fecha de fin" : "Cargá inicio y fin para ver el total"}
        </span>
        <div className="flex gap-2">
          <Link href={cancelHref} className="h-9 rounded-md px-4 text-sm leading-9 hover:bg-muted">
            Cancelar
          </Link>
          <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">{draft ? "Guardar cambios" : "Guardar borrador"}</button>
        </div>
      </div>
    </form>
  );
}
