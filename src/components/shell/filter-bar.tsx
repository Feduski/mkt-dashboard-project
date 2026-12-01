"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ALL = "__all";

export interface FilterOptions {
  clients: { id: string; name: string; agency: string }[];
  brands: { id: string; name: string; clientId: string }[];
  showClient: boolean;
  showCampaignFilters: boolean;
}

export function FilterBar({ clients, brands, showClient, showCampaignFilters }: FilterOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const cliente = params.get("cliente") ?? "";
  const marca = params.get("marca") ?? "";
  const canal = params.get("canal") ?? "";
  const tipo = params.get("tipo") ?? "";
  const moneda = params.get("moneda") ?? "ARS";

  const set = (changes: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (!v || v === ALL || (k === "moneda" && v === "ARS")) sp.delete(k);
      else sp.set(k, v);
    }
    const qs = sp.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const clientBrands = brands.filter((b) => !cliente || b.clientId === cliente);
  const showBrand = clientBrands.length > 1 || Boolean(marca);
  const agencies = [...new Set(clients.map((c) => c.agency))];
  const active = [cliente, marca, canal, tipo].filter(Boolean).length;

  return (
    <div className={cn("flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60")}>
      {showClient && (
        <Select value={cliente || ALL} onValueChange={(v) => set({ cliente: v, marca: null })}>
          <SelectTrigger className="w-48" aria-label="Cliente">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los clientes</SelectItem>
            {agencies.map((a) => (
              <SelectGroup key={a}>
                <SelectLabel>{a}</SelectLabel>
                {clients
                  .filter((c) => c.agency === a)
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      )}
      {showCampaignFilters && showBrand && (
        <Select value={marca || ALL} onValueChange={(v) => set({ marca: v })}>
          <SelectTrigger className="w-40" aria-label="Marca">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas las marcas</SelectItem>
            {clientBrands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {showCampaignFilters && (
        <>
          <Select value={canal || ALL} onValueChange={(v) => set({ canal: v })}>
            <SelectTrigger className="w-36" aria-label="Canal">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Meta + Google</SelectItem>
              <SelectItem value="meta">Solo Meta</SelectItem>
              <SelectItem value="google">Solo Google</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tipo || ALL} onValueChange={(v) => set({ tipo: v })}>
            <SelectTrigger className="w-40" aria-label="Tipo de campaña">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Branding + Performance</SelectItem>
              <SelectItem value="BR">Branding (BR)</SelectItem>
              <SelectItem value="PF">Performance (PF)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={moneda} onValueChange={(v) => set({ moneda: v })}>
            <SelectTrigger className="w-24" aria-label="Moneda">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ARS">ARS</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
            </SelectContent>
          </Select>
        </>
      )}
      {active > 0 && (
        <button
          type="button"
          onClick={() => set({ cliente: null, marca: null, canal: null, tipo: null })}
          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" /> Limpiar filtros
        </button>
      )}
    </div>
  );
}
