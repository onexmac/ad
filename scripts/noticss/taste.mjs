/**
 * Noticss: what readers lean toward, for the brief (1.3.1). The portal adds up
 * the readers' likes, follows and long reads by lens, place, tag and outlet
 * (app/(noticss)/kit/noticss/store/taste/route.ts) and hands the totals over;
 * generate.mjs turns them into a paragraph that steers the suggestions only.
 * The day's storylines and Titulares are the news, whatever anyone likes.
 *
 * Null when it can't be had (outside the workflow, the portal down, nobody
 * has marked anything yet): the edition is made as before.
 */
import { inWorkflow, PORTAL, token } from "./portal.mjs";

/** The least to go on before it steers anything. */
const MIN_EXAMPLES = 5;

export async function readersTaste() {
  if (!inWorkflow()) return null;
  try {
    const res = await fetch(`${PORTAL}/kit/noticss/store/taste`, {
      headers: { authorization: `Bearer ${await token()}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${res.status}`);
    const t = await res.json();
    console.log(
      `taste: ${t.readers} readers, ${t.examples} examples; more of ${t.liked.map((x) => x.label).join(", ") || "nothing yet"}; less of ${t.disliked.map((x) => x.label).join(", ") || "nothing yet"}`,
    );
    if (t.examples < MIN_EXAMPLES || (!t.liked.length && !t.disliked.length)) return null;
    return t;
  } catch (err) {
    console.warn(`taste: not read (${err instanceof Error ? err.message : err}); the edition is made without it`);
    return null;
  }
}

/** The paragraph for the research desks: their wider net leans toward it. */
export function tasteForResearch(t) {
  if (!t) return "";
  return `LO QUE EL LECTOR VIENE MARCANDO en Noticss (sus me gusta, los temas que sigue, lo que lee hasta el final): le interesa más ${list(t.liked)}${t.disliked.length ? `; le interesa menos ${list(t.disliked)}` : ""}. Esto vale SOLO para la red más ancha de sugerencias: inclinala hacia lo que le interesa, sin cerrarla (dos o tres historias siempre fuera de esos temas, para que descubra), y no traigás lo que marcó de menos salvo que sea grande. Las historias del día y los titulares no cambian por esto.`;
}

/** The sentence for the structure step's rule on suggestions. */
export function tasteForSuggestions(t) {
  if (!t) return "";
  return ` Al elegirlas, preferí las que tocan lo que el lector viene marcando con me gusta (${list(t.liked)})${t.disliked.length ? ` y dejá fuera lo que marcó de menos (${list(t.disliked)}), salvo que sea grande` : ""}; mantené dos o tres fuera de sus temas, para que descubra. Esto no toca los subjects ni los titulares.`;
}

const list = (xs) => xs.map((x) => x.label).join(", ") || "nada en particular";
