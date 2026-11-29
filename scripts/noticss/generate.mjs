/**
 * Noticss: the model's part of an edition. Two calls on purpose:
 *
 *   1. research: web search, returns prose notes organised by storyline;
 *   2. structure: turns those notes into the brief (structured output).
 *
 * Keeping them apart keeps the search tool and the constrained output from
 * interacting, and the second call is cheap and deterministic.
 *
 * The research starts from the front pages of Costa Rica's and the world's
 * papers (web fetch), then searches seven lenses. The brief is not a list of
 * headlines: it clusters the news into storylines, writes what each one
 * means, and marks the few that are the day's Titulares. Nothing is guessed:
 * a value the sources do not give is null.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Brief, CATEGORIES, INDICATORS } from "./schema.mjs";

/** The model, overridable with the repository variable NOTICSS_MODEL. */
const MODEL = process.env.NOTICSS_MODEL || "claude-opus-5-5";
const BETAS = ["server-side-fallback-2026-07-01"];

const slotName = (slot) => (slot === "manana" ? "de la mañana" : "de la tarde");

/**
 * The edition's five figures, researched in a call of their own: inside the
 * story research they were crowded out (0.9.0 came back with none).
 */
const FIGURES = ({ date }) => `Hoy es ${date}. Buscá las últimas observaciones publicadas de estas cinco cifras, cada una con su fecha y su fuente (nombre y URL):
1. Tipo de cambio de venta de referencia del BCCR (colones por dólar).
2. Tasa Básica Pasiva (BCCR).
3. Drewry World Container Index, contenedor de 40 pies (USD).
4. Índice de precios de construcción del INEC: cemento.
5. Índice de precios de construcción del INEC: varilla de acero.

Para cada una: el valor, su fecha, el valor anterior si aparece (para el cambio) y la historia reciente si una fuente la trae, en orden cronológico. Si una serie no aparece, decí "serie no encontrada". Solo lo que las fuentes respalden: no estimés ni interpolés.

Devolvé notas breves en prosa, una por cifra. No devuelvas JSON.`;

/**
 * Front pages read first, so the edition starts from what the country's and
 * the world's papers lead with, not only from what searches turn up. Web fetch
 * can only open URLs that appear in the conversation, so they are listed here.
 */
const FRONT_PAGES = {
  cr: [
    "https://www.elfinancierocr.com/",
    "https://www.larepublica.net/",
    "https://www.nacion.com/",
    "https://www.crhoy.com/",
    "https://observador.cr/",
    "https://delfino.cr/",
  ],
  // El País, BBC Mundo, AP and Reuters refuse web fetch (url_not_allowed on
  // 29 Nov); these opened, or are worth the try. The others are searched.
  mundo: ["https://www.aljazeera.com/", "https://www.france24.com/es/", "https://www.dw.com/es/", "https://www.infobae.com/america/"],
};

const RESEARCH = ({ date, slot, previous }) => `Hoy es ${date} y estás preparando la edición ${slotName(slot)} de Noticss, un diario breve para un lector en Cartago, Costa Rica: dirige una empresa constructora y desarrolladora, y lee el país y el mundo, no solo su sector. Noticss es su diario, no un boletín de la construcción.

PRIMERO, LAS PORTADAS. Abrí con web fetch las portadas de estos medios y anotá lo que llevan arriba hoy:
- Costa Rica: ${FRONT_PAGES.cr.join(", ")}
- Mundo: ${FRONT_PAGES.mundo.join(", ")}
Si una portada no abre, seguí con las otras y buscá ese medio con web search. El País, BBC Mundo, Reuters y AP no se abren con web fetch: buscalos con web search. Lo que esté arriba en varias portadas es una historia del día, sea del tema que sea: una elección decisiva en un país grande, una guerra, una decisión de gobierno, una gran empresa que se vende o se compra.

Después buscá las noticias de las últimas ${slot === "manana" ? "24" : "12"} horas en siete lentes. Cada una trae algo o dice explícitamente que no hubo nada:
1. NEGOCIOS: empresas y mercados, en Costa Rica y en el mundo: resultados, inversiones, compras y ventas de empresas (también una empresa costarricense que vende una filial afuera), aperturas y cierres, comercio, turismo, restaurantes y consumo, banca y financiamiento, bolsas, startups, entrevistas con ejecutivos y las decisiones de gestión que mueven a una industria. El Financiero y La República son la base.
2. POLÍTICA nacional seria (nada de farándula): Asamblea Legislativa, Ejecutivo, presupuesto, Contraloría, Sala IV, municipalidades, elecciones.
3. ECONOMÍA: BCCR (tasa de política, inflación, tipo de cambio), Hacienda (déficit, deuda), empleo, crédito, consumo, INEC, y la economía del mundo que mueve a la de Costa Rica.
4. GEOPOLÍTICA, o el mundo: elecciones y gobiernos de los países que pesan (Estados Unidos, Europa, América Latina, China), guerras, cumbres, comercio y aranceles, migración. Lo grande del mundo va aunque no tenga un efecto directo en Costa Rica.
5. CONSTRUCCIÓN: CFIA, permisos, SETENA, AyA, Cámara de la Construcción, vivienda y crédito hipotecario, e insumos (cemento, acero, agregados, combustible, flete).
6. TECNOLOGÍA: tecnología y vida digital en Costa Rica y el mundo: consumo digital y redes, telecomunicaciones, IA, plataformas, ciberseguridad, empresas tecnológicas y su empleo en el país.
7. BUENAS NOTICIAS: lo que está saliendo bien en el mundo y en Costa Rica: avances de ciencia y salud, conservación y ambiente, menos pobreza o más acceso, comunidades que resuelven algo, logros costarricenses. Siempre hay algo: traé al menos tres, con fuente sólida como todo lo demás (nada de cadenas virales, publicidad ni notas de relleno).

${previous ? `La edición anterior (${previous.label}) ya contó estas historias:\n${previous.titles.map((t) => `- [${t.id}] ${t.title}`).join("\n")}\nRepetí una solo si hay novedades, y decí cuáles. ` : ""}${slot === "tarde" ? "Es la edición de la tarde: priorizá lo que cambió desde la mañana." : ""}

Organizá las notas POR HISTORIA, no por lente: una lente es un ángulo, una historia es una línea narrativa concreta. Para cada historia: un título de trabajo específico, su lente, en cuántas portadas apareció, los hechos, cifras, citas y fechas que la componen (cada uno con fuente, nombre y URL, y fecha), qué significa y qué vigilar. Qué significa para el país o para el mundo cuando es una historia de todos; para quien construye y vende vivienda en Cartago solo cuando de verdad lo toca. No fuerces la construcción.

Aparte, una RED MÁS ANCHA de 12 a 16 historias más para sugerencias, repartidas entre las siete lentes y con más mundo: negocios y empresas, economía global, geopolítica, tecnología e IA, buenas noticias, historia y sociedad cuando tengan relación con esas lentes, gestión de empresas. Menos urgentes, igual de sólidas, cada una con sus fuentes.

Reglas: solo lo que las fuentes respalden; no estimés, no interpolés, no rellenés; si un valor no aparece, "no encontrado". Separá el hecho de tu lectura. Nada de farándula, deportes ni sucesos, salvo efecto económico directo.

Devolvé notas en prosa, organizadas por historia. No devuelvas JSON.`;

const STRUCTURE = ({ date, slot, notes, previous }) => `Convertí estas notas en la edición ${slotName(slot)} del ${date} de Noticss.

NOTAS:
${notes}

Reglas:
- "subjects": entre 9 y 14 historias del día, de todas las lentes que trajeron algo. SIEMPRE al menos dos de NEGOCIOS (hay negocios todos los días: una empresa que se vende o abre, un sector que sube o baja, el consumo, el turismo) y una o dos de BUENAS NOTICIAS (category "buenas"). Una lente no queda solo en "suggestions": si trajo historias, la mejor va a "subjects". UN SUBJECT ES UNA HISTORIA: si dos historias solo comparten la lente, son dos. Nunca agrupés por lente.
- "headline": los TITULARES del día. true en 4 a 7 subjects: lo que un lector informado en Costa Rica tiene que saber hoy, del país o del mundo, sea cual sea su lente. Lo que abre varias portadas es titular (una elección decisiva en España o en Estados Unidos lo es, aunque no toque la construcción). Con variedad: no más de dos de la misma lente. Una buena noticia es titular solo si es noticia grande. En "suggestions", siempre false.
- "suggestions": entre 10 y 16 historias de la red más ancha, con el mismo formato. Ninguna repite un subject del día.
- "id" de un subject: corto, en minúsculas y con guiones (por ejemplo "jornadas-4x3"). ${previous ? `Si es la continuación de una historia de la edición anterior, usá exactamente su id: ${previous.titles.map((t) => t.id).join(", ")}.` : ""} Los ids de los snippets: el id del subject más un sufijo ("jornadas-4x3-votacion").
- "title": específico y corto. Nunca el nombre de la lente.
- "synopsis": el análisis en TRES frases y MÁXIMO 420 caracteres: qué pasa, por qué importa (al país, al mundo, o a quien dirige una empresa en Cartago: lo que aplique, sin forzar la construcción), qué vigilar. Concreto: cifras, plazos, quién decide.
- "scope": "cr" si la historia es costarricense, "mundo" si es internacional aunque tenga efecto local.
- "category": una de ${CATEGORIES.join(" | ")}. "buenas" es la de BUENAS NOTICIAS.
- "importance" del subject: 3 si es de lo más importante del día o cambia una decisión esta semana, 2 si hay que saberlo, 1 si es contexto.
- "snippets": de 2 a 5 por historia, un átomo cada uno (un hecho, una cifra, una cita o una fecha). "kind": fact | quote | number | event. "headline" corto. "body" en una o dos frases. "why" solo si la implicación no es obvia; si no, null. "published": la fecha de la fuente (AAAA-MM-DD) o null. "tags": de 1 a 3, en minúsculas. "source": nombre del medio y URL de la nota.
- "image": siempre null en subjects y snippets (las fotos se resuelven después).
- "indicators": exactamente estos ids, en este orden: ${INDICATORS.map((i) => i.id).join(", ")}. "label", "unit" y "note" como en: ${JSON.stringify(INDICATORS)}. "value" como se lee en pantalla ("₡507,40", "3,66 %"), tomado de CIFRAS DEL DÍA, o null si las notas no lo traen. "delta": el cambio contra la observación anterior, o null. "series": la historia reciente en orden cronológico (mínimo 2 puntos) solo si las notas la traen con fuente; si no, null. "seriesNote": de dónde y de cuándo es la serie, o null. NUNCA inventés una cifra ni un punto.
- Español de Costa Rica, registro sobrio.`;

const text = (message) =>
  message.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

function check(message, label) {
  if (message.stop_reason === "refusal") throw new Error(`${label}: refused (${message.stop_details?.category ?? "no category"})`);
  if (message.stop_reason === "max_tokens") throw new Error(`${label}: ran out of tokens`);
  // Server-tool errors arrive as results, not throws.
  const failed = message.content
    .filter((b) => b.type === "web_search_tool_result" && !Array.isArray(b.content))
    .map((b) => b.content?.error_code ?? "unknown");
  if (failed.length) console.warn(`${label}: web search reported ${failed.join(", ")}`);
  const unread = message.content
    .filter((b) => b.type === "web_fetch_tool_result" && b.content?.type !== "web_fetch_result")
    .map((b) => b.content.error_code ?? "unknown");
  if (unread.length) console.warn(`${label}: web fetch reported ${unread.join(", ")}`);
}

// No user_location: web search refuses country "CR" (400, "Country code CR is
// not supported"), and the prompt already places the reader in Cartago. Web
// fetch opens the front pages listed in the prompt (it can only open URLs the
// conversation already holds); a front page is long, so each read is capped.
const STORY_TOOLS = [
  { type: "web_fetch_20260209", name: "web_fetch", max_uses: 12, max_content_tokens: 20000 },
  { type: "web_search_20260209", name: "web_search", max_uses: 36 },
];
const FIGURE_TOOLS = [{ type: "web_search_20260209", name: "web_search", max_uses: 10 }];

/** Which pages web fetch opened and which it could not, for the run's log. */
function fetched(message, label) {
  const asked = new Map(
    message.content.filter((b) => b.type === "server_tool_use" && b.name === "web_fetch").map((b) => [b.id, b.input?.url]),
  );
  for (const b of message.content.filter((x) => x.type === "web_fetch_tool_result")) {
    const ok = b.content?.type === "web_fetch_result";
    console.log(`${label}: fetch ${ok ? "ok" : b.content?.error_code ?? "failed"} ${asked.get(b.tool_use_id) ?? "?"}`);
  }
}

async function research(client, label, prompt, tools, effort) {
  let messages = [{ role: "user", content: prompt }];
  // The server's search loop can pause; resume it as it is, a few times at most.
  for (let turn = 0; turn < 5; turn++) {
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 64000,
        betas: BETAS,
        fallbacks: "default",
        output_config: { effort },
        tools,
        messages,
      })
      .finalMessage();
    check(message, label);
    fetched(message, label);
    if (message.stop_reason !== "pause_turn") {
      const notes = text(message);
      if (!notes) throw new Error(`${label}: no text returned`);
      return notes;
    }
    messages = [messages[0], { role: "assistant", content: message.content }];
  }
  throw new Error(`${label}: still paused after 5 turns`);
}

async function structure(client, ctx, notes) {
  const message = await client.beta.messages
    .stream({
      model: MODEL,
      max_tokens: 64000,
      betas: BETAS,
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(Brief) },
      messages: [{ role: "user", content: STRUCTURE({ ...ctx, notes }) }],
    })
    .finalMessage();
  check(message, "structure");
  return Brief.parse(JSON.parse(text(message)));
}

/** Researches and writes the brief: { subjects, suggestions, indicators }. */
export async function generate(ctx) {
  const client = new Anthropic();
  console.log(`researching ${ctx.date} (${ctx.slot}) with ${MODEL}…`);
  // The stories and the figures are researched side by side.
  const [stories, figures] = await Promise.all([
    research(client, "research", RESEARCH(ctx), STORY_TOOLS, "high"),
    research(client, "figures", FIGURES(ctx), FIGURE_TOOLS, "medium"),
  ]);
  const notes = `${stories}\n\nCIFRAS DEL DÍA:\n${figures}`;
  console.log(`notes: ${stories.length} chars of stories, ${figures.length} of figures; structuring…`);
  return structure(client, ctx, notes);
}
