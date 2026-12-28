import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { finestrella } from "./finestrella";
import { avvisa } from "./menu";
import { t } from "./lingua";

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
    else avvisa(t("Hai già l'ultima versione, Airix {versione}.", { versione: await getVersion() }));
  } catch (errore) {
    avvisa(t("Impossibile cercare aggiornamenti: {errore}", { errore: String(errore) }));
  }
}

/** Mostra la versione nuova e la installa se si sceglie "Aggiorna ora". */
async function proponi({ versione, note }: Novita): Promise<void> {
  const attuale = await getVersion();
  await finestrella<never>(t("Aggiornamento disponibile"), (finestra, fine) => {
    const testo = document.createElement("p");
    testo.className = "principale";
    testo.textContent = t("È disponibile Airix {versione}; ora hai la {attuale}.", { versione, attuale });
    finestra.append(testo);
    if (note) {
      const dettaglio = document.createElement("pre");
      dettaglio.className = "note";
      dettaglio.textContent = note;
      finestra.append(dettaglio);
    }
    const stato = document.createElement("p");
    stato.textContent =
      t("Airix si chiude, installa la versione nuova e si riapre: le shell aperte si chiudono.");
    const azioni = document.createElement("div");
    azioni.className = "azioni";
    const dopo = document.createElement("button");
    dopo.textContent = t("Più tardi");
    dopo.onclick = () => fine(null);
    const ora = document.createElement("button");
    ora.className = "primario";
    ora.textContent = t("Aggiorna ora");
    ora.onclick = () => {
      ora.disabled = dopo.disabled = true;
      ora.textContent = t("Scarico e installo…");
      // Se va bene, l'installer chiude Airix e lo riapre aggiornato.
      invoke("installa_aggiornamento").catch((errore) => {
        ora.disabled = dopo.disabled = false;
        ora.textContent = t("Riprova");
        stato.textContent = t("Aggiornamento non riuscito: {errore}", { errore: String(errore) });
      });
    };
    azioni.append(dopo, ora);
    finestra.append(stato, azioni);
    ora.focus();
  });
}
