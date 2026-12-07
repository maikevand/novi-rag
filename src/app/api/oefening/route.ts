// RAG (oefening "chunks verkennen", kant-en-klaar): open /api/oefening in de browser.
// Je hoeft hier niets te bouwen. Verander VRAAG, TEKST of INSTELLINGEN, ververs de pagina en vergelijk de resultaten.
// Werk je in je eigen project? Kopieer dit bestand en maakChunks(), en zet je eigen lange tekst en vraag erin.
import { cosineSimilarity, embedMany } from 'ai';
import { connection } from 'next/server';
import { maakChunks } from '@/lib/vacature/chunks';
import { EMBEDDING_MODEL } from '@/lib/vacature/embedding';

// Een vraag waarvan het antwoord in één zin van de tekst staat
const VRAAG = 'Heb ik ervaring als schipper nodig?';

// Een lange tekst. Deze vacature is verzonnen.
const TEKST =
    'Medior Backend Developer bij Havenlicht Logistiek in Rotterdam. Havenlicht Logistiek plant het vervoer van containers tussen de haven van Rotterdam en distributiecentra in heel Nederland. ' +
    'Elke dag rijden er honderden vrachtwagens op basis van de planning die ons platform maakt. Wij zoeken een medior backend developer die dat platform sneller en betrouwbaarder maakt. ' +
    'Wat ga je doen? Je bouwt nieuwe services in TypeScript en Node.js, die ritten plannen op basis van verkeersinformatie, openingstijden van terminals en de beschikbaarheid van chauffeurs. ' +
    'Je ontwerpt de datamodellen in PostgreSQL en je zorgt dat de koppelingen met de systemen van de terminals blijven werken, ook als die systemen traag reageren. ' +
    'Je werkt in een team van vijf developers, een product owner en een planner die precies weet hoe het in de praktijk gaat. Twee keer per jaar loop je een dag mee in de haven. ' +
    'Wie ben jij? Je hebt minimaal drie jaar ervaring met backend development, bij voorkeur in TypeScript. Je hebt gewerkt met relationele databases en je begrijpt hoe je een API ontwerpt die andere teams graag gebruiken. ' +
    'Ervaring met planning of logistiek is mooi meegenomen, maar niet nodig. Je bent nieuwsgierig, je stelt vragen aan de planners en je denkt mee over wat echt nodig is. ' +
    'Wat bieden wij? Je verdient tussen 3900 en 4800 euro bruto per maand, afhankelijk van je ervaring. Je krijgt een elektrische leaseauto, die je ook privé mag gebruiken, en een laadpas voor onderweg. ' +
    'Daarnaast krijg je 26 vakantiedagen, een goed pensioen en een opleidingsbudget van 1500 euro per jaar. Thuiswerken kan twee dagen per week. ' +
    'Ons kantoor ligt aan het water, met uitzicht op de schepen, en op vrijdag eten we samen. ' +
    'Solliciteren? Stuur je cv en een korte motivatie. Na een kennismakingsgesprek volgt een technisch gesprek, waarin je samen met twee developers een probleem uit onze praktijk bespreekt.';

// Drie groottes met overlap, en één keer zonder overlap. Houd de overlap kleiner dan de helft van de grootte.
const INSTELLINGEN = [
    { grootte: 400, overlap: 150 },
    // { grootte: 800, overlap: 150 },
    // { grootte: 1500, overlap: 150 },
    // { grootte: 800, overlap: 0 },
];

export async function GET() {
    // Altijd bij een request uitvoeren, nooit vooraf tijdens de build
    await connection();

    const resultaten = [];

    for (const { grootte, overlap } of INSTELLINGEN) {
        const chunks = maakChunks(TEKST, grootte, overlap);

        // In één keer de embeddings van de vraag en van alle chunks: de eerste is de vraag
        const { embeddings } = await embedMany({ model: EMBEDDING_MODEL, values: [VRAAG, ...chunks] });
        const [vraagEmbedding, ...chunkEmbeddings] = embeddings;

        // Per chunk de score ten opzichte van de vraag, van hoog naar laag
        const scores = chunks
            .map((chunk, index) => ({
                score: Number(cosineSimilarity(vraagEmbedding, chunkEmbeddings[index]).toFixed(3)),
                chunk,
            }))
            .sort((a, b) => b.score - a.score);

        resultaten.push({ grootte, overlap, aantalChunks: chunks.length, besteChunk: scores[0], alleScores: scores });
    }

    return Response.json({ vraag: VRAAG, tekens: TEKST.length, resultaten });
}
