import {
  TUTTA,
  creaFinestra,
  elencoFinto,
  finestrellaFinta,
  prompt,
  scrivi,
} from "./finestra";
import { crea, type Scena } from "./scena";

/** Un layout si salva con un nome e si riapre in un'altra sessione. */
export function scenaLayout(): Scena {
  const finestra = creaFinestra();

  /** La sessione con i tre pannelli del layout. */
  const divisa = (nomi: string[], attiva = 0) => {
    finestra.pulisci();
    finestra.schede(nomi, attiva);
    finestra.pannelli([
      { area: [0, 0, 55, 100], righe: [prompt("PS C:\\sito>", "", true)], attivo: true },
      { area: [55, 0, 45, 50], righe: [prompt("dev@ubuntu:~/api$")] },
      {
        area: [55, 50, 45, 50],
        righe: [prompt("PS C:\\sito>", "ssh dev@web-1"), prompt("dev@web-1:~$")],
      },
    ]);
  };
  const vuota = () => {
    finestra.pulisci();
    finestra.schede(["PowerShell"]);
    finestra.pannelli([{ area: TUTTA, righe: [prompt("PS C:\\>", "", true)] }]);
  };
  const elenco = (nomi: string[], scelta = 0) =>
    finestra.sopra(finestrellaFinta("Apri un layout", elencoFinto(nomi, scelta)));

  return {
    titolo: "Layout salvati",
    introduzione:
      "Salva una sessione com'è e riaprila quando serve, con gli stessi pannelli al loro posto.",
    disegno: finestra.disegno,
    passi: [
      {
        tasti: ["Ctrl", "Shift", "S"],
        testo: "Salva con un nome divisioni, shell, cartelle e connessioni ssh",
        prepara: () => divisa(["PowerShell"]),
        esegui: async (attesa) => {
          const campo = crea("div", "campo-finto");
          finestra.sopra(finestrellaFinta("Salva il layout della sessione", campo));
          await attesa(500);
          await scrivi([campo], "sito", attesa);
          await attesa(600);
          divisa(["sito"]);
        },
      },
      {
        tasti: ["Ctrl", "Shift", "O"],
        testo: "Riapre un layout in una nuova sessione, e le connessioni ripartono",
        prepara: vuota,
        esegui: async (attesa) => {
          elenco(["database", "sito"]);
          await attesa(800);
          elenco(["database", "sito"], 1);
          await attesa(800);
          divisa(["PowerShell", "sito"], 1);
        },
      },
      {
        tasti: ["Canc"],
        testo: "Nell'elenco, elimina il layout selezionato",
        prepara: () => {
          vuota();
          elenco(["database", "sito"]);
        },
        esegui: () => elenco(["sito"]),
      },
    ],
  };
}
