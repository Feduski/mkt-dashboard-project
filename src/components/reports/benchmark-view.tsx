import { getBenchmarkDoc } from "@/lib/data/benchmark-content";
import { BenchmarkDocument } from "./doc/benchmark-document";

// Benchmark de competencia: se muestra con el mismo formato de documento que
// se descarga en PDF, así lo que ve el cliente en la app y lo que recibe es igual.
export function BenchmarkView({ clientId, client, date, author }: { clientId: string; client: string; date: string; author: string }) {
  return (
    <div className="doc-sheet rounded-xl border">
      <BenchmarkDocument doc={getBenchmarkDoc(clientId, client)} date={date} author={author} />
    </div>
  );
}
