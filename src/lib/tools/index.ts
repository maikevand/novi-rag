// Les 12: alle tools in één object. De route geeft dit object aan streamText(), en de client leidt er de types van af.
import { analyseerVacature } from "@/lib/tools/analyseerVacature";
import { zoekVacatures } from "@/lib/tools/zoekVacatures";
// Les 13: opslaan met goedkeuring en zoeken op betekenis
import { slaVacatureOp } from "@/lib/tools/slaVacatureOp";
import { zoekOpgeslagenVacatures } from "@/lib/tools/zoekOpgeslagenVacatures";
// TODO (RAG): importeer zoekInVacatureteksten en voeg die hieronder toe
import { zoekInVacatureteksten } from "@/lib/tools/zoekInVacatureteksten";

export const tools = {
  zoekVacatures,
  analyseerVacature,
  slaVacatureOp,
  zoekOpgeslagenVacatures,
  zoekInVacatureteksten,
};
