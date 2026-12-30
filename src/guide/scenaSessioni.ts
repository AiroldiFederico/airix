import { TUTTA, creaFinestra, prompt, scrivi, uscita } from "./finestra";
import { riempiSegnalibri } from "./scenaSegnalibri";
import type { Scena } from "./scena";

/** Le schede: si aprono, si scorrono, si rinominano e si chiudono. */
export function scenaSessioni(): Scena {
  const finestra = creaFinestra();
  riempiSegnalibri(finestra.laterale);

  const powershell = () => [
    prompt("PS C:\\sito>", "npm run dev"),
    uscita("VITE ready in 312 ms"),
    uscita("http://localhost:5173/"),
  ];
  const ubuntu = () => [prompt("dev@ubuntu:~$", "", true)];

  /** Mostra le sessioni `nomi` con i pannelli della prima o della seconda. */
  const mostra = (nomi: string[], attiva: number, barra = false) => {
    finestra.pulisci();
    finestra.laterale.classList.toggle("aperta", barra);
    finestra.pannelli([{ area: TUTTA, righe: attiva ? ubuntu() : powershell() }]);
    return finestra.schede(nomi, attiva);
  };
  const DUE = ["PowerShell", "Ubuntu"];
  const RINOMINATE = ["sito", "Ubuntu"];

  return {
    titolo: "Sessioni",
    introduzione:
      "Ogni scheda è una sessione, con i suoi pannelli. Quelle nascoste restano in esecuzione.",
    disegno: finestra.disegno,
    passi: [
      {
        tasti: ["Ctrl", "Shift", "T"],
        testo: "Apre una nuova sessione, come il + accanto alle schede",
        prepara: () => mostra(["PowerShell"], 0),
        esegui: () => void mostra(DUE, 1),
      },
      {
        tasti: ["Ctrl", "PagSu"],
        testo: "Passa alla sessione precedente; con PagGiù alla successiva",
        prepara: () => mostra(DUE, 1),
        esegui: () => void mostra(DUE, 0),
      },
      {
        gesto: "Doppio clic sul nome",
        testo: "Rinomina la sessione; Invio conferma",
        prepara: () => {
          const [prima] = mostra(DUE, 0);
          finestra.mostraPuntatore(() => finestra.puntaSu(prima));
        },
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          await attesa(80);
          await finestra.clic(attesa);
          const [prima] = mostra(["", "Ubuntu"], 0);
          prima.classList.add("rinomina");
          await attesa(300);
          await scrivi([prima], "sito", attesa);
          await attesa(500);
          mostra(RINOMINATE, 0);
        },
      },
      {
        tasti: ["F12"],
        testo: "Mostra o nasconde la barra laterale, con i segnalibri",
        prepara: () => mostra(RINOMINATE, 0),
        esegui: () => void finestra.laterale.classList.add("aperta"),
      },
      {
        gesto: "Clic con la rotella",
        testo: "Su una scheda la chiude, dopo una conferma, come la ✕",
        prepara: () => {
          const [, seconda] = mostra(RINOMINATE, 0, true);
          finestra.mostraPuntatore(() => finestra.puntaSu(seconda));
        },
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          mostra(["sito"], 0, true);
        },
      },
    ],
  };
}
