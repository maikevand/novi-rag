// RAG: hier komt alles rond chunks op één plek.

// RAG (kant-en-klaar): knipt een tekst in stukken van ongeveer `grootte` tekens, die `overlap` tekens overlappen.
// Geplakte teksten hebben vaak geen witregels meer, daarom knippen we op lengte en schuiven we op naar de laatste punt,
// zodat een zin niet halverwege stopt. De grootte en overlap kies je zelf in de oefening.
// De standaardwaarden passen bij de voorbeeldvacatures (1100 tot 1900 tekens). Pas ze aan na de oefening.

import type { Vacature } from "@/lib/vacature/schema";
import { embedMany } from "ai";
import { EMBEDDING_MODEL } from "@/lib/vacature/embedding";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export function maakChunks(tekst: string, grootte = 400, overlap = 100) {
  const chunks: string[] = [];
  let start = 0;

  while (start < tekst.length) {
    let eind = Math.min(start + grootte, tekst.length);

    // Knip bij voorkeur na een punt, zodat een zin niet halverwege stopt
    const punt = tekst.lastIndexOf(". ", eind);
    if (eind < tekst.length && punt > start + grootte / 2) {
      eind = punt + 1;
    }

    const chunk = tekst.slice(start, eind).trim();
    if (chunk) chunks.push(chunk);
    if (eind >= tekst.length) break;
    start = eind - overlap;
  }

  return chunks;
}

// TODO: maak een functie die bepaalt welke tekst je per chunk embedt.
//       Zet boven de chunk een korte aanduiding van de vacature, zoals de functietitel en het bedrijf.

export function chunkEmbeddingTekst(vacature: Vacature, chunk: string) {
  return `${vacature.functietitel} bij ${vacature.bedrijf}\n${chunk}`;
}

// TODO: maak een functie indexeerVacature(vacatureId, vacature, tekst) die:
//       - de tekst in chunks knipt met maakChunks()
//       - met embedMany() in één keer de embeddings van alle chunks maakt
//       - de chunks opslaat in je nieuwe tabel. In de gegenereerde types is een vector-kolom een string: gebruik JSON.stringify()

export async function indexeerVacature(
  vacatureId: string,
  vacature: Vacature,
  tekst: string,
) {
  const chunks = maakChunks(tekst);

  const { embeddings } = await embedMany({
    model: EMBEDDING_MODEL,
    values: chunks.map((chunk) => chunkEmbeddingTekst(vacature, chunk)),
  });

  const supabase = createSupabaseServerClient();

  const { error } = await supabase.from("vacature_chunks").insert(
    chunks.map((inhoud, positie) => ({
      vacature_id: vacatureId,
      positie,
      inhoud,
      embedding: JSON.stringify(embeddings[positie]),
    })),
  );

  if (error) throw error;
}
