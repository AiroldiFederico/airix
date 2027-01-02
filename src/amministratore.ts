import { invoke } from "@tauri-apps/api/core";
import { finestrella } from "./finestrella";
import { t } from "./lingua";
import { avvisa } from "./menu";

/**
 * Vero se si può aprire una shell da amministratore. Serve il `sudo` di Windows
 * 11, che è spento finché non lo si accende: in quel caso spiega come si fa e
 * offre di aprire le impostazioni giuste.
 */
export async function amministratorePronto(): Promise<boolean> {
  const stato = await invoke<"pronto" | "spento" | "assente">("stato_sudo");
  if (stato === "pronto") return true;
  if (stato === "assente") {
    avvisa(t("Per una shell da amministratore serve Windows 11 24H2 o successivo."));
    return false;
  }
  const apri = await finestrella<true>(t("Prima va acceso sudo"), (finestra, fine) => {
    const passi = [
      t("Airix apre le shell da amministratore con sudo, che in Windows è spento."),
      t("Nelle impostazioni per sviluppatori accendi «Abilita sudo» e scegli la modalità «Inline», poi riprova da qui."),
    ].map((testo) => {
      const passo = document.createElement("p");
      passo.className = "principale";
      passo.textContent = testo;
      return passo;
    });
    const azioni = document.createElement("div");
    azioni.className = "azioni";
    const annulla = document.createElement("button");
    annulla.textContent = t("Annulla");
    annulla.onclick = () => fine(null);
    const impostazioni = document.createElement("button");
    impostazioni.className = "primario";
    impostazioni.textContent = t("Apri impostazioni");
    impostazioni.onclick = () => fine(true);
    azioni.append(annulla, impostazioni);
    finestra.append(...passi, azioni);
    impostazioni.focus();
  });
  if (apri) await invoke("apri_impostazioni_sudo");
  return false;
}
