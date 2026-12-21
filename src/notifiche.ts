import { invoke } from "@tauri-apps/api/core";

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
  const secondi = Math.round(durata / 1000);
  const tempo = secondi < 60 ? `${secondi} s` : `${Math.floor(secondi / 60)} min ${secondi % 60} s`;
  invoke("notifica", {
    titolo:
      codice === 0 ? "Comando finito" : `Comando non riuscito (codice ${codice})`,
    testo: `${riga.trim() || "Comando"}\nDurata: ${tempo}`,
  }).catch(console.error);
}
