import { getCurrentWindow } from "@tauri-apps/api/window";
import type { Direzione } from "./pannelli";
import { alternaPin, osservaPin, pinAttivo } from "./pin";
import { etichetta, osservaLingua, t, type Testo } from "./lingua";

/** Icone di Segoe Fluent Icons, il carattere delle icone di Windows 11. */
const ICONE = {
  nuova: "\uE710",
  fissa: "\uE718",
  fissata: "\uE840",
  riduci: "\uE921",
  ingrandisci: "\uE922",
  ripristina: "\uE923",
  chiudi: "\uE8BB",
};

/** Un riquadro diviso come la finestra o il pannello: in Segoe non ci sono tutti. */
const disegno = (linee: string) =>
  `<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="${linee}"/></svg>`;
const DISEGNI = {
  barra: disegno("M5.5 2.5v11"),
  riga: disegno("M8 2.5v11"),
  colonna: disegno("M1.5 8h13"),
  layout: disegno("M6.5 2.5v11M6.5 8h8"),
};

/** Ciò che i pulsanti della barra chiedono alle sessioni. */
export interface AzioniTitolo {
  alternaBarra(): void;
  nuova(): void;
  /** Mostra nel punto indicato le shell con cui aprire una sessione. */
  scegliShell(x: number, y: number): void;
  dividi(direzione: Direzione): void;
  /** Mostra il menu dei layout nel punto indicato. */
  layout(x: number, y: number): void;
}

export interface Titolo {
  /** La barra intera, da mettere in cima alla finestra. */
  elemento: HTMLElement;
  /** Dove vanno le schede delle sessioni, quando stanno in alto. */
  schede: HTMLElement;
  /** Il nome della sessione visibile, quando le schede non si vedono. */
  nome: HTMLElement;
  /** Accanto al nome: la shell o la macchina del pannello attivo. */
  ambiente: HTMLElement;
}

/**
 * La barra del titolo disegnata da Airix al posto di quella di Windows: il
 * pulsante della barra laterale, quelli per dividere il pannello e per i layout, le schede o il nome della sessione, il `+` per
 * una nuova sessione e i pulsanti della finestra. Trascinando le zone vuote si
 * sposta la finestra; il doppio clic la ingrandisce.
 */
export function creaTitolo(azioni: AzioniTitolo): Titolo {
  const finestra = getCurrentWindow();
  const elemento = document.createElement("header");
  elemento.className = "titolo";
  elemento.dataset.tauriDragRegion = "";

  const pulsante = (icona: string, nome: Testo, azione: () => unknown) => {
    const pulsante = document.createElement("button");
    pulsante.className = "icona";
    pulsante.textContent = icona;
    etichetta(pulsante, { title: nome, "aria-label": nome });
    // Il fuoco resta al terminale.
    pulsante.onmousedown = (evento) => evento.preventDefault();
    pulsante.onclick = () => void Promise.resolve(azione()).catch(console.error);
    return pulsante;
  };

  const disegnato = (disegno: string, nome: Testo, azione: () => unknown) => {
    const elemento = pulsante("", nome, azione);
    elemento.classList.add("disegnata");
    elemento.innerHTML = disegno;
    return elemento;
  };
  const layout = disegnato(DISEGNI.layout, "Layout salvati", () => {
    const { left, bottom } = layout.getBoundingClientRect();
    azioni.layout(left, bottom);
  });
  const nuova = pulsante(
    ICONE.nuova,
    "Nuova sessione (Ctrl+Shift+T), clic destro per scegliere la shell",
    () => azioni.nuova(),
  );
  nuova.oncontextmenu = () => {
    const { left, bottom } = nuova.getBoundingClientRect();
    azioni.scegliShell(left, bottom);
  };

  const schede = document.createElement("div");
  schede.className = "schede";
  schede.role = "tablist";
  // Il riquadro trascina la finestra; il testo, con il doppio clic, si rinomina.
  const riquadroNome = document.createElement("div");
  riquadroNome.className = "nome-sessione";
  riquadroNome.dataset.tauriDragRegion = "";
  const nome = document.createElement("span");
  etichetta(nome, { title: "Doppio clic per rinominare la sessione" });
  const ambiente = document.createElement("small");
  ambiente.className = "ambiente";
  ambiente.dataset.tauriDragRegion = "";
  riquadroNome.append(nome, ambiente);
  // Lo spazio libero, da cui si trascina la finestra.
  const vuoto = document.createElement("div");
  vuoto.className = "vuoto";
  vuoto.dataset.tauriDragRegion = "";

  const ingrandisci = pulsante(ICONE.ingrandisci, "Ingrandisci", () =>
    finestra.toggleMaximize(),
  );
  const controlli = document.createElement("div");
  controlli.className = "controlli";
  const chiudi = pulsante(ICONE.chiudi, "Chiudi", () => finestra.close());
  chiudi.classList.add("chiudi");
  const fissa = pulsante(ICONE.fissa, "Sempre in primo piano", alternaPin);
  const aggiornaPin = () => {
    fissa.textContent = pinAttivo() ? ICONE.fissata : ICONE.fissa;
    fissa.title = pinAttivo()
      ? t("Non tenere sempre in primo piano (Ctrl+Alt+P)")
      : t("Tieni sempre in primo piano (Ctrl+Alt+P)");
    fissa.setAttribute("aria-pressed", String(pinAttivo()));
  };
  osservaPin(aggiornaPin);
  osservaLingua(aggiornaPin);
  aggiornaPin();
  controlli.append(
    fissa,
    pulsante(ICONE.riduci, "Riduci a icona", () => finestra.minimize()),
    ingrandisci,
    chiudi,
  );

  elemento.append(
    disegnato(DISEGNI.barra, "Barra laterale (F12)", () => azioni.alternaBarra()),
    disegnato(DISEGNI.riga, "Dividi a destra (Ctrl+Alt+R)", () => azioni.dividi("riga")),
    disegnato(DISEGNI.colonna, "Dividi in basso (Ctrl+Alt+D)", () => azioni.dividi("colonna")),
    layout,
    schede,
    nuova,
    riquadroNome,
    vuoto,
    controlli,
  );

  // Ingrandita, il pulsante diventa "Ripristina".
  const aggiorna = async () => {
    const ingrandita = await finestra.isMaximized();
    ingrandisci.textContent = ingrandita ? ICONE.ripristina : ICONE.ingrandisci;
    ingrandisci.title = ingrandita ? t("Ripristina") : t("Ingrandisci");
  };
  void finestra.onResized(() => void aggiorna().catch(console.error));
  osservaLingua(() => void aggiorna().catch(console.error));
  void aggiorna().catch(console.error);

  return { elemento, schede, nome, ambiente };
}
