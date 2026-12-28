import { getCurrentWindow } from "@tauri-apps/api/window";
import { avvisa } from "./menu";
import { t } from "./lingua";

const CHIAVE = "airix.pin";
let attivo = localStorage.getItem(CHIAVE) === "true";
const osservatori = new Set<() => void>();

/** Vero se la finestra resta sopra a quelle degli altri programmi. */
export const pinAttivo = (): boolean => attivo;

/** Avvisa a ogni cambio; la funzione restituita smette. */
export function osservaPin(osservatore: () => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}

/** Riporta la finestra alla scelta fatta: serve anche uscendo dalla tendina. */
export const applicaPin = (): Promise<void> => getCurrentWindow().setAlwaysOnTop(attivo);

/** Fissa la finestra in primo piano o la libera; la scelta resta alle aperture successive. */
export async function alternaPin(): Promise<void> {
  // La tendina è già sempre in primo piano.
  if (document.documentElement.classList.contains("tendina")) return;
  attivo = !attivo;
  try {
    await applicaPin();
    localStorage.setItem(CHIAVE, String(attivo));
  } catch (errore) {
    attivo = !attivo;
    avvisa(t("Impossibile fissare la finestra: {errore}.", { errore: String(errore) }));
  }
  for (const osservatore of osservatori) osservatore();
}

if (attivo) applicaPin().catch(console.error);
