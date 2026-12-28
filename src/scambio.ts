import { invoke } from "@tauri-apps/api/core";
import { avvisa } from "./menu";
import {
  aggiungiTutti,
  gruppi,
  pulisciPercorso,
  tutti,
  type Segnalibro,
  type Tipo,
} from "./segnalibri";
import { t } from "./lingua";

/** Il file esportato: `airix` dice cosa contiene, `versione` in che formato. */
interface File {
  airix: "segnalibri";
  versione: 1;
  gruppi: string[];
  segnalibri: Segnalibro[];
}

/** Fa scegliere un file e ci scrive tutti i segnalibri, con i loro gruppi. */
export async function esporta(): Promise<void> {
  const file: File = {
    airix: "segnalibri",
    versione: 1,
    gruppi: gruppi(),
    segnalibri: tutti(),
  };
  try {
    const testo = JSON.stringify(file, null, 2) + "\n";
    const percorso = await invoke<string | null>("esporta_segnalibri", { testo });
    if (percorso) avvisa(t("Segnalibri esportati in {percorso}", { percorso }));
  } catch (errore) {
    avvisa(t("Segnalibri non esportati: {errore}.", { errore: String(errore) }));
  }
}

/** Fa scegliere un file esportato e aggiunge i suoi segnalibri a quelli che ci sono. */
export function importa(): void {
  const scelta = document.createElement("input");
  scelta.type = "file";
  scelta.accept = ".json";
  scelta.onchange = async () => {
    const file = scelta.files?.[0];
    if (!file) return;
    const letti = interpreta(await file.text().catch(() => ""));
    if (!letti) return avvisa(t("{file} non è un file di segnalibri di Airix.", { file: file.name }));
    const { aggiunti, presenti } = aggiungiTutti(letti.segnalibri, letti.gruppi);
    const esito = [
      t("Segnalibri importati: {numero}", { numero: aggiunti }),
      presenti && t("già presenti: {numero}", { numero: presenti }),
      letti.scartati && t("non validi: {numero}", { numero: letti.scartati }),
    ];
    avvisa(`${esito.filter(Boolean).join(", ")}.`);
  };
  scelta.click();
}

/** Il contenuto di un file esportato, senza le voci non valide; nulla se è altro. */
function interpreta(
  testo: string,
): { segnalibri: Segnalibro[]; gruppi: string[]; scartati: number } | undefined {
  let file: Partial<Record<keyof File, unknown>> | null;
  try {
    file = JSON.parse(testo);
  } catch {
    return undefined;
  }
  if (file?.airix !== "segnalibri" || !Array.isArray(file.segnalibri)) return undefined;
  const segnalibri = file.segnalibri.map(valida).filter((voce) => voce !== undefined);
  const percorsi = Array.isArray(file.gruppi) ? file.gruppi : [];
  return {
    segnalibri,
    gruppi: percorsi.map(percorsoDi).filter((percorso) => percorso !== undefined),
    scartati: file.segnalibri.length - segnalibri.length,
  };
}

/**
 * Un testo su una riga sola. Il file può venire da altri: un a capo nascosto in
 * un comando lo eseguirebbe anche scegliendo "Scrivi senza eseguire".
 */
const riga = (valore: unknown): string | undefined =>
  typeof valore === "string" && !/\p{Cc}/u.test(valore) ? valore.trim() || undefined : undefined;

const percorsoDi = (valore: unknown): string | undefined =>
  pulisciPercorso(riga(valore) ?? "") || undefined;

function valida(voce: unknown): Segnalibro | undefined {
  const { nome, tipo, valore, gruppo } = (voce ?? {}) as Record<string, unknown>;
  const dati = { nome: riga(nome), valore: riga(valore) };
  if (!dati.nome || !dati.valore || !tipoValido(tipo)) return undefined;
  return { nome: dati.nome, tipo, valore: dati.valore, gruppo: percorsoDi(gruppo) };
}

function tipoValido(tipo: unknown): tipo is Tipo {
  return tipo === "cartella" || tipo === "comando" || tipo === "connessione";
}
