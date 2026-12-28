import { invoke } from "@tauri-apps/api/core";
import type { IMarker, Terminal } from "@xterm/xterm";
import { finestrella } from "./finestrella";
import { t, type Testo } from "./lingua";

export type Azione = "rosso" | "giallo" | "verde" | "blu" | "notifica";

/** Quando nell'output compare `testo`, fai `azione`. */
export interface Regola {
  /** Testo semplice, o espressione regolare tra barre: `/err(or)?/`. */
  testo: string;
  azione: Azione;
}

const AZIONI: { azione: Azione; nome: Testo; colore?: string }[] = [
  { azione: "rosso", nome: "Rosso", colore: "#f85149" },
  { azione: "giallo", nome: "Giallo", colore: "#d29922" },
  { azione: "verde", nome: "Verde", colore: "#3fb950" },
  { azione: "blu", nome: "Blu", colore: "#388bfd" },
  { azione: "notifica", nome: "Notifica" },
];

const CHIAVE = "airix.trigger";
let regole: Regola[] = leggi();
let compilate = compila(regole);

function leggi(): Regola[] {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE) ?? "[]");
  } catch {
    return [];
  }
}

function salva(nuove: Regola[]): void {
  regole = nuove;
  compilate = compila(nuove);
  localStorage.setItem(CHIAVE, JSON.stringify(nuove));
}

/** L'espressione di una regola, o `null` se tra barre non è valida. */
function espressione(testo: string): RegExp | null {
  const [, corpo] = /^\/(.+)\/$/.exec(testo) ?? [];
  try {
    return corpo
      ? new RegExp(corpo, "i")
      : new RegExp(testo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  } catch {
    return null;
  }
}

function compila(regole: Regola[]) {
  return regole.flatMap((regola) => {
    const cerca = espressione(regola.testo);
    return cerca ? [{ regola, cerca }] : [];
  });
}

/** Una notifica per regola ogni tanti millisecondi, al massimo. */
const PAUSA_NOTIFICHE = 5000;
const ultimaNotifica = new Map<string, number>();

/**
 * Applica le regole alle righe che `terminale` completa: le controlla una volta
 * sola, appena vanno a capo, unendo quelle spezzate dalla larghezza.
 */
export class Trigger {
  /** La prima riga non ancora controllata. */
  private prossima?: IMarker;

  constructor(private readonly terminale: Terminal) {
    terminale.onWriteParsed(() => this.controlla());
  }

  private controlla(): void {
    const buffer = this.terminale.buffer.active;
    // vim, htop e simili disegnano lo schermo: non è output da controllare.
    if (buffer.type !== "normal" || compilate.length === 0) return;
    const cursore = buffer.baseY + buffer.cursorY;
    let riga = this.prossima && !this.prossima.isDisposed ? this.prossima.line : 0;

    while (riga < cursore) {
      let testo = buffer.getLine(riga)?.translateToString(true) ?? "";
      let altezza = 1;
      while (buffer.getLine(riga + altezza)?.isWrapped) {
        // La riga continua in quella del cursore: non è ancora finita.
        if (riga + altezza >= cursore) break;
        testo += buffer.getLine(riga + altezza)!.translateToString(true);
        altezza++;
      }
      if (riga + altezza >= cursore && buffer.getLine(cursore)?.isWrapped) break;
      if (testo.trim()) this.applica(testo, riga - cursore, altezza);
      riga += altezza;
    }
    this.prossima?.dispose();
    this.prossima = this.terminale.registerMarker(riga - cursore);
  }

  /** `scarto` è la distanza della riga da quella del cursore. */
  private applica(testo: string, scarto: number, altezza: number): void {
    for (const { regola, cerca } of compilate) {
      if (!cerca.test(testo)) continue;
      const { colore } = AZIONI.find(({ azione }) => azione === regola.azione)!;
      if (colore) this.evidenzia(scarto, altezza, colore);
      else notifica(regola, testo);
    }
  }

  private evidenzia(scarto: number, altezza: number, colore: string): void {
    const marker = this.terminale.registerMarker(scarto);
    if (!marker) return;
    const decorazione = this.terminale.registerDecoration({
      marker,
      width: this.terminale.cols,
      height: altezza,
      overviewRulerOptions: { color: colore },
    });
    decorazione?.onRender((elemento) => {
      elemento.style.background = `color-mix(in srgb, ${colore} 22%, transparent)`;
      elemento.style.pointerEvents = "none";
    });
  }
}

function notifica(regola: Regola, testo: string): void {
  const adesso = Date.now();
  if (document.hasFocus()) return;
  if (adesso - (ultimaNotifica.get(regola.testo) ?? 0) < PAUSA_NOTIFICHE) return;
  ultimaNotifica.set(regola.testo, adesso);
  invoke("notifica", {
    titolo: t("Trigger: {testo}", { testo: regola.testo }),
    testo: testo.trim().slice(0, 200),
  }).catch(console.error);
}

/** L'elenco delle regole, con Canc per eliminarle e Ctrl+N per aggiungerne. */
export async function gestisciTrigger(): Promise<void> {
  for (;;) {
    const scelta = await elenco();
    if (scelta !== "nuovo") return;
    const nuova = await chiediRegola();
    if (nuova) salva([...regole, nuova]);
  }
}

function elenco(): Promise<"nuovo" | null> {
  return finestrella<"nuovo">(t("Trigger"), (finestra, fine) => {
    const lista = document.createElement("div");
    lista.className = "elenco";
    lista.tabIndex = -1;
    const nuovo = document.createElement("button");
    nuovo.className = "nuovo";
    nuovo.textContent = t("+ Nuovo trigger");
    nuovo.onclick = () => fine("nuovo");
    const nota = document.createElement("p");
    finestra.append(lista, nuovo, nota);

    let scelta = 0;
    const mostra = () => {
      scelta = Math.min(scelta, Math.max(regole.length - 1, 0));
      lista.replaceChildren(
        ...regole.map((regola, indice) => {
          const voce = document.createElement("div");
          voce.className = "segnalibro";
          voce.ariaSelected = String(indice === scelta);
          const { nome, colore } = AZIONI.find(({ azione }) => azione === regola.azione)!;
          const titolo = document.createElement("span");
          titolo.textContent = regola.testo;
          if (colore) titolo.style.borderLeft = `4px solid ${colore}`;
          const dettaglio = document.createElement("small");
          dettaglio.textContent = colore
            ? t("evidenzia in {colore}", { colore: t(nome).toLowerCase() })
            : t("notifica di Windows");
          if (!espressione(regola.testo)) dettaglio.textContent += ` · ${t("espressione non valida")}`;
          voce.append(titolo, dettaglio);
          voce.onclick = () => {
            scelta = indice;
            mostra();
          };
          return voce;
        }),
      );
      nota.textContent = regole.length
        ? t("↑ ↓ scelgono · Canc elimina · Ctrl+N nuovo · Esc chiude")
        : t("Nessun trigger: Ctrl+N o il pulsante qui sopra per aggiungerne uno.");
    };
    finestra.addEventListener("keydown", (evento) => {
      const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
      if (passo && regole.length) {
        evento.preventDefault();
        scelta = (scelta + passo + regole.length) % regole.length;
        mostra();
      } else if (evento.key === "Delete" && regole[scelta]) {
        evento.preventDefault();
        salva(regole.filter((_, indice) => indice !== scelta));
        mostra();
      } else if (evento.key === "n" && evento.ctrlKey) {
        evento.preventDefault();
        fine("nuovo");
      }
    });
    mostra();
    finestra.focus();
  });
}

/** Il modulo per una regola nuova; `null` se si annulla. */
function chiediRegola(): Promise<Regola | null> {
  return finestrella<Regola>(t("Nuovo trigger"), (finestra, fine) => {
    let azione: Azione = "rosso";
    const etichetta = document.createElement("label");
    etichetta.textContent = t("Quando nell'output compare");
    const testo = document.createElement("input");
    testo.type = "text";
    testo.spellcheck = false;
    testo.placeholder = t("error   oppure   /err(or)?\\b/");
    etichetta.append(testo);
    const tipi = document.createElement("div");
    tipi.className = "tipi";
    tipi.role = "radiogroup";
    const pulsanti = AZIONI.map((voce) => {
      const pulsante = document.createElement("button");
      pulsante.textContent = t(voce.nome);
      pulsante.role = "radio";
      if (voce.colore) pulsante.style.borderBottom = `3px solid ${voce.colore}`;
      pulsante.onmousedown = (evento) => evento.preventDefault();
      pulsante.onclick = () => scegli(voce.azione);
      return pulsante;
    });
    const scegli = (scelta: Azione) => {
      azione = scelta;
      pulsanti.forEach((pulsante, indice) =>
        pulsante.setAttribute("aria-checked", String(AZIONI[indice].azione === scelta)),
      );
    };
    tipi.append(...pulsanti);
    const nota = document.createElement("p");
    nota.textContent =
      t("Maiuscole e minuscole non contano. Tra barre è un'espressione regolare. Invio salva · Esc annulla");
    finestra.append(etichetta, tipi, nota);
    scegli("rosso");

    testo.onkeydown = (evento) => {
      if (evento.key !== "Enter") return;
      evento.preventDefault();
      const valore = testo.value.trim();
      if (!valore) return;
      if (!espressione(valore)) {
        nota.textContent = t("Espressione regolare non valida: correggila o togli le barre.");
        return;
      }
      fine({ testo: valore, azione });
    };
    testo.focus();
  });
}
