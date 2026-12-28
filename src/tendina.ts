import { invoke } from "@tauri-apps/api/core";
import { avvisa } from "./menu";
import { applicaPin } from "./pin";
import { t } from "./lingua";

const CHIAVE = "airix.tendina";
let attiva = false;

export const tendinaAttiva = (): boolean => attiva;

/**
 * Accende o spegne la finestra a tendina: senza cornice, in alto sullo schermo,
 * mostrata e nascosta con Win+\ da qualunque programma. La scelta resta alle
 * aperture successive.
 */
export async function impostaTendina(accesa: boolean): Promise<void> {
  try {
    await invoke("imposta_tendina", { attiva: accesa });
    attiva = accesa;
    // Uscendo, la tendina toglie anche il primo piano.
    if (!accesa) await applicaPin();
    // Nella tendina i pulsanti della finestra non servono: si nasconde con Win+\.
    document.documentElement.classList.toggle("tendina", accesa);
    localStorage.setItem(CHIAVE, String(accesa));
    if (accesa) avvisa(t("Finestra a tendina: Win+\\ la mostra e la nasconde."));
  } catch (errore) {
    avvisa(t("Finestra a tendina non disponibile: {errore}.", { errore: String(errore) }));
  }
}

if (localStorage.getItem(CHIAVE) === "true") impostaTendina(true);
