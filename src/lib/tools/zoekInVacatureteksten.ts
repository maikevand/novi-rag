import { tool } from "ai";
import { z } from "zod";
import { zoekInChunks } from "@/lib/vacature/cruds";

export const zoekInVacatureteksten = tool({
  description: `
        Zoek in de volledige teksten van opgeslagen vacatures.

        Gebruik deze tool voor inhoudelijke vragen over
        arbeidsvoorwaarden, salaris, leaseauto's,
        opleidingsbudgetten, werkzaamheden en functie-eisen.

        Gebruik zoekOpgeslagenVacatures wanneer de gebruiker
        een overzicht van opgeslagen vacatures wil of zoekt
        naar bepaalde functies, niveaus of vaardigheden.

        Gebruik zoekVacatures voor het zoeken naar nieuwe
        vacatures.

        Formuleer altijd een zelfstandige zoekvraag op basis
        van de volledige gesprekscontext.
    `,

  inputSchema: z.object({
    zoekvraag: z
      .string()
      .describe(
        "Een zelfstandige zoekvraag waarin het bedrijf, " +
          "de functie en het onderwerp worden genoemd als " +
          "deze bekend zijn. Vermijd verwijzingen zoals " +
          '"die", "daar" en "deze vacature".',
      ),
  }),

  execute: async ({ zoekvraag }) => {
    try {
      console.log("RAG-tool zoekvraag:", zoekvraag);

      const chunks = await zoekInChunks(zoekvraag);

      console.log("RAG-tool chunks:", chunks);

      return chunks;
    } catch (error) {
      console.error("Fout bij zoeken in chunks:", error);

      throw new Error("Zoeken in de vacatureteksten is mislukt.");
    }
  },
});

// RAG: zoeken in de volledige vacatureteksten als tool.

// TODO: maak met tool() een tool zoekInVacatureteksten met:
//   - een description die duidelijk maakt dat de tool zoekt in de volledige teksten van de opgeslagen vacatures,
//     bijvoorbeeld naar arbeidsvoorwaarden, taken of eisen, en wanneer het model juist een van de andere tools gebruikt
//   - een inputSchema met een zelfstandige zoekvraag, zonder woorden als "die" of "daar"
//   - een execute-functie die je zoekfunctie uit src/lib/vacature/cruds.ts aanroept
// TODO: gooi bij een fout een korte, nette foutmelding, zonder technische details
