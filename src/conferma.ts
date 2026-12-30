import { finestrella } from "./finestrella";
import { preferenze } from "./preferenze";
import { t } from "./lingua";

/** Una shell che si sta per chiudere: il comando in esecuzione, se si conosce. */
export interface Viva {
  comando?: string;
}

/**
 * Chiede se chiudere davvero, prima di perdere le shell `vive`. Vero subito se
 * non ce ne sono o se le preferenze non vogliono la conferma.
 */
export async function confermaChiusura(titolo: string, vive: Viva[]): Promise<boolean> {
  if (!vive.length || !preferenze().confermaChiusura) return true;
  const scelta = await finestrella<true>(titolo, (finestra, fine) => {
    const comandi = vive.flatMap(({ comando }) => comando || []);
    if (vive.length > 1) finestra.append(paragrafo(t("Shell aperte: {numero}", { numero: vive.length })));
    if (comandi.length) {
      const elenco = document.createElement("pre");
      elenco.className = "note";
      elenco.textContent = comandi.join("\n");
      finestra.append(paragrafo(t("In esecuzione:")), elenco);
    }
    const nota = document.createElement("p");
    nota.textContent = t("Ciò che è in esecuzione si interrompe.");

    const azioni = document.createElement("div");
    azioni.className = "azioni";
    const annulla = document.createElement("button");
    annulla.textContent = t("Annulla");
    annulla.onclick = () => fine(null);
    const chiudi = document.createElement("button");
    chiudi.className = "primario";
    chiudi.textContent = t("Chiudi");
    chiudi.onclick = () => fine(true);
    azioni.append(annulla, chiudi);
    finestra.append(nota, azioni);
    // Chi stava scrivendo nel terminale non deve confermare con un Invio di troppo.
    annulla.focus();
  });
  return scelta === true;
}

function paragrafo(testo: string): HTMLElement {
  const elemento = document.createElement("p");
  elemento.className = "principale";
  elemento.textContent = testo;
  return elemento;
}
