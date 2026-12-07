// RAG: tijdelijke Route Handler die chunks berekent voor vacatures die al waren opgeslagen. Open /api/chunks-vullen in de browser.
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { indexeerVacature } from "@/lib/vacature/chunks";
import type { Vacature } from "@/lib/vacature/schema";

export async function GET() {
  // Alleen lokaal te gebruiken, niet in productie
  if (process.env.NODE_ENV !== "development") {
    return new Response("Niet beschikbaar", { status: 404 });
  }

  // Altijd bij een request uitvoeren, nooit vooraf tijdens de build
  await connection();

  const supabase = createSupabaseServerClient();

  const { data: vacatures, error } = await supabase
    .from("vacatures")
    .select("*");

  if (error) throw error;

  // TODO: haal alle vacatures op die nog geen chunks hebben
  // TODO: indexeer elke vacature met je functie indexeerVacature() uit src/lib/vacature/chunks.ts
  // TODO: geef terug hoeveel vacatures en chunks er zijn bijgewerkt
  // Tip: verander je later de chunkgrootte, dan moeten alle vacatures opnieuw. Maak daarvoor een optie, bijvoorbeeld /api/chunks-vullen?opnieuw=1

  const { data: bestaandeChunks, error: chunksError } = await supabase
    .from("vacature_chunks")
    .select("vacature_id");

  if (chunksError) throw chunksError;

  const geindexeerdeIds = new Set(
    bestaandeChunks.map((chunk) => chunk.vacature_id),
  );

  let bijgewerkt = 0;
  for (const rij of vacatures) {
    if (geindexeerdeIds.has(rij.id)) continue;

    const vacature: Vacature = {
      functietitel: rij.functietitel,
      bedrijf: rij.bedrijf,
      niveau: rij.niveau as Vacature["niveau"],
      salarisMin: rij.salaris_min,
      salarisMax: rij.salaris_max,
      vaardigheden: rij.vaardigheden,
      remote: rij.remote,
    };

    await indexeerVacature(rij.id, vacature, rij.tekst);
    bijgewerkt++;
  }

  const { count, error: countError } = await supabase
    .from("vacature_chunks")
    .select("*", { count: "exact", head: true });

  if (countError) throw countError;

  return Response.json({ bijgewerkt, totalChunks: count });
}
