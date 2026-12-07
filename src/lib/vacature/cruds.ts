import "server-only";
// Toegevoegd: aparte functie in src/lib die een gecontroleerde vacature opslaat, zoals saveChat() bij de chatgeschiedenis
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Vacature } from "@/lib/vacature/schema";
// Les 13: embeddings maken bij het opslaan en bij het zoeken
import { embeddingTekst, maakEmbedding } from "@/lib/vacature/embedding";
import { indexeerVacature } from "@/lib/vacature/chunks";

// Les 13: drempelwaarde en maximum voor zoeken op betekenis. De drempel is gekozen door te testen met echte zoekvragen.
// RAG: verlaagd van 0.4 naar 0.3 na testen met de voorbeelddata uit supabase/seed.sql. Bij "frontend-functie" scoorde
// Junior Frontend Developer 0.37 en de andere vacatures hooguit 0.29: de sprong zit tussen 0.29 en 0.37.
const MATCH_THRESHOLD = 0.3;
const MATCH_COUNT = 5;

// TODO (RAG): kies een drempelwaarde en een maximum aantal chunks voor het ophalen, door te testen met echte vragen
// RAG: instellingen voor het zoeken in chunks
const CHUNK_MATCH_THRESHOLD = 0.2;
const CHUNK_MATCH_COUNT = 8;

export async function saveVacature(vacature: Vacature, tekst: string) {
  const supabase = createSupabaseServerClient();

  // Les 13: bij het opslaan meteen een embedding maken
  const embedding = await maakEmbedding(embeddingTekst(vacature));

  // camelCase uit het schema wordt hier omgezet naar snake_case in de database
  // TODO (RAG): vraag na de insert het id van de nieuwe vacature op met .select('id').single(), nodig voor de chunks
  const { data, error } = await supabase
    .from("vacatures")
    .insert({
      functietitel: vacature.functietitel,
      bedrijf: vacature.bedrijf,
      niveau: vacature.niveau,
      salaris_min: vacature.salarisMin,
      salaris_max: vacature.salarisMax,
      vaardigheden: vacature.vaardigheden,
      remote: vacature.remote,
      tekst,
      // Les 13: in de gegenereerde types is een vector-kolom een string
      embedding: JSON.stringify(embedding),
    })
    .select("id")
    .single();

  if (error) throw error;
  await indexeerVacature(data.id, vacature, tekst);
  // TODO (RAG): indexeer de vacature met indexeerVacature() uit src/lib/vacature/chunks.ts
}

// TODO (RAG): maak een functie zoekInChunks(vraag) die een embedding maakt van de vraag
//             en met supabase.rpc() je SQL-functie voor de chunks aanroept

// RAG: relevante chunks ophalen bij een zoekvraag
export async function zoekInChunks(vraag: string) {
  const supabase = createSupabaseServerClient();

  const embedding = await maakEmbedding(vraag);

  // RAG: drempelwaarde en maximum gekozen na vijf zoektests.
  // Bij "leaseauto" scoort Wolkenwerk 0.278.
  // Een drempel van 0.3 zou deze relevante chunk uitsluiten.
  // Bij de vraag over thuiswerken zijn 8 chunks nodig
  // om informatie van alle zes bedrijven op te halen.
  // De test over gratis kinderopvang toont aan dat een hoge
  // similarity-score niet altijd betekent dat een chunk
  // het antwoord bevat. Het taalmodel moet dit beoordelen.
  const { data, error } = await supabase.rpc("match_vacature_chunks", {
    query_embedding: JSON.stringify(embedding),
    match_threshold: CHUNK_MATCH_THRESHOLD,
    match_count: CHUNK_MATCH_COUNT,
  });

  if (error) throw error;

  return data;
}

// Les 13: zoeken op betekenis via de SQL-functie match_vacatures, met een optioneel filter op niveau
export async function zoekOpBetekenis(
  zoekvraag: string,
  niveau: string | null,
) {
  const supabase = createSupabaseServerClient();
  const embedding = await maakEmbedding(zoekvraag);

  const { data, error } = await supabase.rpc("match_vacatures", {
    query_embedding: JSON.stringify(embedding),
    match_threshold: MATCH_THRESHOLD,
    match_count: MATCH_COUNT,
    filter_niveau: niveau ?? undefined,
  });

  if (error) throw error;
  return data;
}

// Les 13: de laatst opgeslagen vacatures, voor de pagina /opgeslagen
export async function getOpgeslagenVacatures() {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from("vacatures")
    .select("id, functietitel, bedrijf, niveau, vaardigheden, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw error;
  return data;
}

// Les 13: vergelijkbare vacatures op basis van de embedding die al in de database staat. Er is geen nieuwe embedding nodig.
export async function getVergelijkbareVacatures(vacatureId: string) {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase.rpc("vergelijkbare_vacatures", {
    vacature_id: vacatureId,
    match_count: 3,
  });

  if (error) throw error;
  return data;
}
