import { TUTTA, creaFinestra, creaTesto, finestrellaFinta, prompt, scrivi, uscita } from "./finestra";
import { crea, type Scena } from "./scena";
import { t, type Testo } from "../lingua";

/** Gli stessi colori di trigger.ts. */
const COLORI: [Testo, string][] = [
  ["Rosso", "#f85149"],
  ["Giallo", "#d29922"],
  ["Verde", "#3fb950"],
  ["Blu", "#388bfd"],
  ["Notifica", "transparent"],
];

/** Una regola che colora una riga e una che manda una notifica. */
export function scenaTrigger(): Scena {
  const finestra = creaFinestra();
  finestra.schede(["PowerShell"]);

  const mostra = (...righe: HTMLElement[]) => {
    finestra.pulisci();
    finestra.pannelli([{ area: TUTTA, righe }]);
  };
  const comando = () => prompt("PS C:\\sito>", "npm test");
  const errore = () => {
    const riga = uscita("ERROR: connection refused");
    riga.classList.add("evidenziata");
    return riga;
  };

  return {
    titolo: "Trigger",
    introduzione: "Regole che tengono d'occhio l'output al posto tuo, in tutti i pannelli.",
    disegno: finestra.disegno,
    passi: [
      {
        gesto: "Clic destro → Trigger…",
        testo: "Crea una regola: il testo da cercare, o un'espressione tra barre, e cosa fare",
        prepara: () => mostra(prompt("PS C:\\sito>", "", true)),
        esegui: async (attesa) => {
          const campo = crea("div", "campo-finto");
          const colori = crea("div", "colori-finti");
          colori.append(
            ...COLORI.map(([nome, colore], indice) => {
              const voce = creaTesto("span", nome, indice ? "" : "scelta");
              voce.style.setProperty("--colore", colore);
              return voce;
            }),
          );
          finestra.sopra(
            finestrellaFinta(
              "Nuovo trigger",
              creaTesto("span", "Quando nell'output compare"),
              campo,
              colori,
            ),
          );
          await attesa(600);
          await scrivi([campo], "error", attesa);
          await attesa(900);
        },
      },
      {
        gesto: "Colore",
        testo: "Evidenzia la riga in cui compare il testo",
        prepara: () => mostra(comando()),
        esegui: async (attesa) => {
          const righe = [
            uscita("login ok"),
            uscita("cart ok"),
            errore(),
            uscita("search ok"),
          ];
          for (let quante = 1; quante <= righe.length; quante++) {
            mostra(comando(), ...righe.slice(0, quante));
            await attesa(350);
          }
        },
      },
      {
        gesto: "Notifica",
        testo: "Ti avvisa con Windows, se Airix non è in primo piano",
        prepara: () => {
          mostra(comando(), uscita("login ok"), uscita("cart ok"));
          finestra.disegno.classList.add("dietro");
        },
        esegui: () => {
          const notifica = crea("div", "notifica-finta");
          notifica.append(
            crea("small", "", "Airix"),
            crea("b", "", t("Trigger: {testo}", { testo: "error" })),
            crea("span", "", "ERROR: connection refused"),
          );
          finestra.sopra(notifica);
        },
      },
    ],
  };
}
