import { invoke } from "@tauri-apps/api/core";
import { durata as scriviDurata } from "./comandi";
import { t } from "./lingua";

/** Un comando più breve non merita una notifica. */
export const DURATA_MINIMA = 10_000;

const CHIAVE = "airix.notifiche";
let attive = localStorage.getItem(CHIAVE) !== "no";

export const notificheAttive = (): boolean => attive;

export function alternaNotifiche(): void {
  attive = !attive;
  localStorage.setItem(CHIAVE, attive ? "sì" : "no");
}

/**
 * Avvisa con una notifica di Windows che un comando è finito, se è durato
 * almeno `DURATA_MINIMA` e Airix non è in primo piano: chi guarda non ne ha
 * bisogno.
 */
export function notificaFine(codice: number, riga: string, durata: number): void {
  if (!attive || durata < DURATA_MINIMA || document.hasFocus()) return;
  invoke("notifica", {
    titolo:
      codice === 0 ? t("Comando finito") : t("Comando non riuscito (codice {codice})", { codice }),
    testo: `${riga.trim() || t("Comando")}\n${t("Durata: {durata}", { durata: scriviDurata(durata) })}`,
  }).catch(console.error);
}
