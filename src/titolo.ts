import { getCurrentWindow } from "@tauri-apps/api/window";
import { alternaPin, osservaPin, pinAttivo } from "./pin";

/** Icone di Segoe Fluent Icons, il carattere delle icone di Windows 11. */
const ICONE = {
  barra: "\uE90C",
  nuova: "\uE710",
  fissa: "\uE718",
  fissata: "\uE840",
  riduci: "\uE921",
  ingrandisci: "\uE922",
  ripristina: "\uE923",
  chiudi: "\uE8BB",
};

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
 * pulsante della barra laterale, le schede o il nome della sessione, il `+` per
 * una nuova sessione e i pulsanti della finestra. Trascinando le zone vuote si
 * sposta la finestra; il doppio clic la ingrandisce.
 */
export function creaTitolo(azioni: { alternaBarra(): void; nuova(): void }): Titolo {
  const finestra = getCurrentWindow();
  const elemento = document.createElement("header");
  elemento.className = "titolo";
  elemento.dataset.tauriDragRegion = "";

  const pulsante = (icona: string, nome: string, azione: () => unknown) => {
    const pulsante = document.createElement("button");
    pulsante.className = "icona";
    pulsante.textContent = icona;
    pulsante.title = nome;
    pulsante.setAttribute("aria-label", nome);
    // Il fuoco resta al terminale.
    pulsante.onmousedown = (evento) => evento.preventDefault();
    pulsante.onclick = () => void Promise.resolve(azione()).catch(console.error);
    return pulsante;
  };

  const schede = document.createElement("div");
  schede.className = "schede";
  schede.role = "tablist";
  // Il riquadro trascina la finestra; il testo, con il doppio clic, si rinomina.
  const riquadroNome = document.createElement("div");
  riquadroNome.className = "nome-sessione";
  riquadroNome.dataset.tauriDragRegion = "";
  const nome = document.createElement("span");
  nome.title = "Doppio clic per rinominare la sessione";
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
  const fissa = pulsante(ICONE.fissa, "", alternaPin);
  const aggiornaPin = () => {
    fissa.textContent = pinAttivo() ? ICONE.fissata : ICONE.fissa;
    fissa.title = `${pinAttivo() ? "Non tenere" : "Tieni"} sempre in primo piano (Ctrl+Alt+P)`;
    fissa.setAttribute("aria-label", "Sempre in primo piano");
    fissa.setAttribute("aria-pressed", String(pinAttivo()));
  };
  osservaPin(aggiornaPin);
  aggiornaPin();
  controlli.append(
    fissa,
    pulsante(ICONE.riduci, "Riduci a icona", () => finestra.minimize()),
    ingrandisci,
    chiudi,
  );

  elemento.append(
    pulsante(ICONE.barra, "Barra laterale (F12)", () => azioni.alternaBarra()),
    schede,
    pulsante(ICONE.nuova, "Nuova sessione (Ctrl+Shift+T)", () => azioni.nuova()),
    riquadroNome,
    vuoto,
    controlli,
  );

  // Ingrandita, il pulsante diventa "Ripristina".
  const aggiorna = async () => {
    const ingrandita = await finestra.isMaximized();
    ingrandisci.textContent = ingrandita ? ICONE.ripristina : ICONE.ingrandisci;
    ingrandisci.title = ingrandita ? "Ripristina" : "Ingrandisci";
  };
  void finestra.onResized(() => void aggiorna().catch(console.error));
  void aggiorna().catch(console.error);

  return { elemento, schede, nome, ambiente };
}
