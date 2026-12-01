import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Redacción de textos de reportes con Claude. Se activa sola cuando el
// servidor tiene ANTHROPIC_API_KEY; sin clave, el panel sigue usando el texto
// sugerido armado a partir de los datos.

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export interface DraftTexts {
  intro: string;
  conclusions: string;
}

const SYSTEM = `Sos analista de una agencia de marketing digital de Buenos Aires y redactás los textos de los reportes que lee el cliente.
Escribí en español rioplatense, claro y sin jerga técnica innecesaria.
Usá solo los números que vienen en los datos: no inventes cifras, porcentajes ni causas que no se desprendan de ellos.
Si un indicador empeoró, decilo sin dramatizar y proponé qué hacer.
Bajada: una sola oración que resuma el período.
Conclusiones: entre 3 y 5 párrafos cortos (una o dos oraciones cada uno), separados por una línea en blanco. El último párrafo es el próximo paso.`;

const SCHEMA = {
  type: "object",
  properties: {
    intro: { type: "string" },
    conclusions: { type: "string" },
  },
  required: ["intro", "conclusions"],
  additionalProperties: false,
} as const;

/** Devuelve los textos redactados, o null si la IA no está configurada. */
export async function draftReportTexts(data: string): Promise<DraftTexts | null> {
  if (!aiEnabled()) return null;
  const client = new Anthropic();
  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    // Si el modelo declina por un falso positivo, la API reintenta con el respaldo por defecto
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: `Datos del período:\n\n${data}\n\nRedactá la bajada y las conclusiones del reporte.` }],
  });
  if (response.stop_reason === "refusal") throw new Error("El modelo no redactó el texto");
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("Respuesta sin texto");
  const parsed = JSON.parse(text.text) as DraftTexts;
  return { intro: parsed.intro.trim(), conclusions: parsed.conclusions.replace(/\r\n/g, "\n").trim() };
}
