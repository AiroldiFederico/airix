import {
  TRASCINAMENTO,
  TUTTA,
  creaFinestra,
  creaTesto,
  elencoFinto,
  finestrellaFinta,
  prompt,
  scrivi,
  uscita,
} from "./finestra";
import { crea, type Scena } from "./scena";

/**
 * Disegna i segnalibri nella barra `laterale`; restituisce le voci e i gruppi
 * per nome. `spostato` mette `scp log` nel gruppo Server.
 */
export function riempiSegnalibri(
  laterale: HTMLElement,
  spostato = false,
): Record<string, HTMLElement> {
  const voci: Record<string, HTMLElement> = {};
  const gruppo = (nome: string) => (voci[nome] = crea("div", "gruppo-finto", `▾ ${nome}`));
  const voce = (segno: string, nome: string) => {
    const elemento = crea("div", "rientrato");
    elemento.append(crea("span", "segno", segno), nome);
    return (voci[nome] = elemento);
  };
  const scp = voce("$", "scp log");
  laterale.replaceChildren(
    creaTesto("div", "Segnalibri", "intestazione"),
    gruppo("Web"),
    voce("▸", "C:\\sito"),
    voce("$", "npm run dev"),
    ...(spostato ? [] : [scp]),
    gruppo("Server"),
    voce("⇄", "web-1"),
    ...(spostato ? [scp] : []),
  );
  return voci;
}

/** I segnalibri nella barra laterale e la ricerca veloce. */
export function scenaSegnalibri(): Scena {
  const finestra = creaFinestra();
  finestra.laterale.classList.add("aperta");
  finestra.schede(["PowerShell"]);
  let voci: Record<string, HTMLElement> = {};

  /** Un pannello con la riga `riga`, e i segnalibri. */
  const mostra = (righe = [prompt("PS C:\\sito>", "", true)], spostato = false) => {
    finestra.pulisci();
    voci = riempiSegnalibri(finestra.laterale, spostato);
    finestra.pannelli([{ area: TUTTA, righe }]);
  };
  /** Come `mostra`, con il puntatore sulla voce `nome`. */
  const pronto = (nome: string) => () => {
    mostra();
    finestra.mostraPuntatore(() => finestra.puntaSu(voci[nome]));
    voci[nome].classList.add("toccato");
  };
  const righe = (...elementi: HTMLElement[]) =>
    finestra.pannelli([{ area: TUTTA, righe: elementi }]);

  return {
    titolo: "Segnalibri",
    introduzione:
      "Cartelle, comandi e connessioni che usi spesso, in gruppi, nella barra laterale (F12).",
    disegno: finestra.disegno,
    passi: [
      {
        gesto: "Clic",
        testo: "Va nella cartella o esegue il comando nel pannello attivo",
        prepara: pronto("npm run dev"),
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          righe(prompt("PS C:\\sito>", "npm run dev"));
          await attesa(500);
          righe(
            prompt("PS C:\\sito>", "npm run dev"),
            uscita("VITE ready in 312 ms"),
            uscita("http://localhost:5173/"),
          );
        },
      },
      {
        tasti: ["Maiusc", "clic"],
        testo: "Scrive il comando senza eseguirlo",
        prepara: pronto("npm run dev"),
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          righe(prompt("PS C:\\sito>", "npm run dev", true));
        },
      },
      {
        gesto: "{?} nel comando",
        testo: "Lo scrive con il cursore in quel punto: lo completi e premi Invio",
        prepara: pronto("scp log"),
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          const riga = prompt("PS C:\\sito>", "scp web-1:", true);
          riga.append(" .");
          righe(riga);
          await attesa(900);
          await scrivi([riga.querySelector(".comando-finto")!], "app.log", attesa);
        },
      },
      {
        gesto: "Trascina un segnalibro",
        testo: "Lo sposta in un altro gruppo; anche i gruppi stanno uno dentro l'altro",
        prepara: pronto("scp log"),
        esegui: async (attesa) => {
          finestra.trascina();
          voci["scp log"].classList.add("preso");
          finestra.puntaSu(voci.Server);
          await attesa(TRASCINAMENTO);
          voci.Server.classList.add("toccato");
          await attesa(400);
          mostra(undefined, true);
          voci["scp log"].classList.add("toccato");
        },
      },
      {
        tasti: ["Ctrl", "Shift", "B"],
        testo: "Ricerca veloce da tastiera, per nome o per contenuto",
        prepara: () => mostra(undefined, true),
        esegui: async (attesa) => {
          const campo = crea("div", "campo-finto");
          const cerca = (...nomi: string[]) =>
            finestra.sopra(finestrellaFinta("Segnalibri", campo, elencoFinto(nomi)));
          cerca("C:\\sito", "npm run dev", "web-1", "scp log");
          await attesa(600);
          await scrivi([campo], "web", attesa);
          // Anche `scp log` contiene "web": nel comando, non nel nome.
          cerca("web-1", "scp log");
        },
      },
    ],
  };
}
