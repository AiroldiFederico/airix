import { SearchAddon, type ISearchOptions } from "@xterm/addon-search";
import type { Terminal } from "@xterm/xterm";
import type { Testo } from "./lingua";
import { schemaCorrente } from "./temi";
import { etichetta, t } from "./lingua";

/** Evidenziazione dei risultati: scura sui temi scuri, chiara su quelli chiari. */
const opzioni = (): ISearchOptions => ({
  decorations: schemaCorrente().scuro
    ? {
        matchBackground: "#5a4a1e",
        matchOverviewRuler: "#a08040",
        activeMatchBackground: "#b07a1a",
        activeMatchColorOverviewRuler: "#f0b040",
      }
    : {
        matchBackground: "#fff0b3",
        matchOverviewRuler: "#d0a000",
        activeMatchBackground: "#ffc94d",
        activeMatchColorOverviewRuler: "#b07a00",
      },
});

/**
 * Barra di ricerca nello storico di un terminale, in alto a destra nel
 * `contenitore`. `Invio` va al risultato precedente (più vecchio), `Maiusc+Invio`
 * al successivo, `Esc` chiude e ridà la tastiera al terminale.
 */
export class Ricerca {
  private readonly cerca = new SearchAddon();
  private readonly barra = document.createElement("div");
  private readonly campo = document.createElement("input");
  private readonly conteggio = document.createElement("span");

  constructor(
    contenitore: HTMLElement,
    private readonly terminale: Terminal,
  ) {
    terminale.loadAddon(this.cerca);

    this.barra.className = "ricerca";
    this.barra.hidden = true;
    this.campo.type = "text";
    this.campo.spellcheck = false;
    etichetta(this.campo, { placeholder: "Cerca", "aria-label": "Cerca nello storico" });
    this.conteggio.className = "conteggio";

    const pulsante = (testo: string, titolo: Testo, azione: () => void) => {
      const elemento = document.createElement("button");
      elemento.textContent = testo;
      etichetta(elemento, { title: titolo });
      // Il fuoco resta al campo.
      elemento.onmousedown = (evento) => evento.preventDefault();
      elemento.onclick = azione;
      return elemento;
    };
    this.barra.append(
      this.campo,
      this.conteggio,
      pulsante("↑", "Precedente (Invio)", () => this.vai(-1)),
      pulsante("↓", "Successivo (Maiusc+Invio)", () => this.vai(1)),
      pulsante("✕", "Chiudi (Esc)", () => this.chiudi()),
    );
    // Il menu del terminale non serve sopra la barra.
    this.barra.addEventListener("contextmenu", (evento) => evento.stopPropagation());
    contenitore.append(this.barra);

    this.cerca.onDidChangeResults(({ resultIndex, resultCount }) => {
      this.conteggio.textContent = !this.campo.value
        ? ""
        : resultCount === 0
          ? t("nessuno")
          : resultIndex < 0
            ? `${resultCount}+`
            : t("{indice} di {totale}", { indice: resultIndex + 1, totale: resultCount });
    });
    // Dal basso verso l'alto: di solito si cerca qualcosa di appena passato.
    this.campo.oninput = () => this.vai(-1);
    this.campo.onkeydown = (evento) => {
      if (evento.key === "Enter") {
        evento.preventDefault();
        this.vai(evento.shiftKey ? 1 : -1);
      } else if (evento.key === "Escape") {
        evento.preventDefault();
        this.chiudi();
      }
    };
  }

  /** Mostra la barra, con il testo selezionato nel terminale se c'è. */
  apri(): void {
    const selezione = this.terminale.getSelection();
    if (selezione && !selezione.includes("\n")) this.campo.value = selezione;
    this.barra.hidden = false;
    this.campo.focus();
    this.campo.select();
    if (this.campo.value) this.vai(-1);
  }

  chiudi(): void {
    this.barra.hidden = true;
    this.cerca.clearDecorations();
    this.conteggio.textContent = "";
    this.terminale.focus();
  }

  private vai(verso: -1 | 1): void {
    const testo = this.campo.value;
    if (!testo) {
      this.cerca.clearDecorations();
      this.conteggio.textContent = "";
      return;
    }
    if (verso < 0) this.cerca.findPrevious(testo, opzioni());
    else this.cerca.findNext(testo, opzioni());
  }
}
