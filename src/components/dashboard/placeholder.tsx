import { Construction } from "lucide-react";
import { PageHeader } from "./bits";

export function ModulePlaceholder({ title, description, items }: { title: string; description: string; items: string[] }) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={title} description={description} />
      <div className="rounded-xl border border-dashed bg-card p-8">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Construction className="size-4 text-warning" /> En construcción para la demo
        </div>
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
