import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { finestrella } from "./finestrella";
import { avvisa } from "./menu";

interface Novita {
  versione: string;
  note: string | null;
}

const CHIAVE = "airix.aggiornamenti";
/** Quanto aspettare dopo l'avvio: prima conta aprire le shell. */
const ATTESA = 4000;

export const controlloAttivo = (): boolean => localStorage.getItem(CHIAVE) !== "no";

export function impostaControllo(attivo: boolean): void {
  localStorage.setItem(CHIAVE, attivo ? "sì" : "no");
}

/** All'avvio, se è attivo: senza rete o senza novità non dice nulla. */
export function controllaAllAvvio(): void {
  if (!controlloAttivo()) return;
  setTimeout(() => {
    invoke<Novita | null>("cerca_aggiornamento")
      .then((novita) => novita && proponi(novita))
      .catch(console.error);
  }, ATTESA);
}

/** Su richiesta, dalle preferenze: dice sempre com'è andata. */
export async function cercaOra(): Promise<void> {
  try {
    const novita = await invoke<Novita | null>("cerca_aggiornamento");
    if (novita) await proponi(novita);
    else avvisa(`Hai già l'ultima versione, Airix ${await getVersion()}.`);
  } catch (errore) {
    avvisa(`Impossibile cercare aggiornamenti: ${errore}`);
  }
}

/** Mostra la versione nuova e la installa se si sceglie "Aggiorna ora". */
async function proponi({ versione, note }: Novita): Promise<void> {
  const attuale = await getVersion();
  await finestrella<never>("Aggiornamento disponibile", (finestra, fine) => {
    const testo = document.createElement("p");
    testo.className = "principale";
    testo.textContent = `È disponibile Airix ${versione}; ora hai la ${attuale}.`;
    finestra.append(testo);
    if (note) {
      const dettaglio = document.createElement("pre");
      dettaglio.className = "note";
      dettaglio.textContent = note;
      finestra.append(dettaglio);
    }
    const stato = document.createElement("p");
    stato.textContent =
      "Airix si chiude, installa la versione nuova e si riapre: le shell aperte si chiudono.";
    const azioni = document.createElement("div");
    azioni.className = "azioni";
    const dopo = document.createElement("button");
    dopo.textContent = "Più tardi";
    dopo.onclick = () => fine(null);
    const ora = document.createElement("button");
    ora.className = "primario";
    ora.textContent = "Aggiorna ora";
    ora.onclick = () => {
      ora.disabled = dopo.disabled = true;
      ora.textContent = "Scarico e installo…";
      // Se va bene, l'installer chiude Airix e lo riapre aggiornato.
      invoke("installa_aggiornamento").catch((errore) => {
        ora.disabled = dopo.disabled = false;
        ora.textContent = "Riprova";
        stato.textContent = `Aggiornamento non riuscito: ${errore}`;
      });
    };
    azioni.append(dopo, ora);
    finestra.append(stato, azioni);
    ora.focus();
  });
}
