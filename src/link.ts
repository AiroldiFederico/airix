import { invoke } from "@tauri-apps/api/core";
import { WebLinksAddon } from "@xterm/addon-web-links";
import type { ITerminalAddon, Terminal } from "@xterm/xterm";
import { t } from "./lingua";
import { avvisa } from "./menu";

/** Di quanti pixel può muoversi il mouse durante un clic; oltre, è una selezione. */
const TOLLERANZA = 4;

/**
 * I link di un terminale: un clic li apre nel browser, sia gli indirizzi scritti
 * per esteso sia i testi con un link sotto (OSC 8). Con il mouse sopra, in basso
 * a sinistra compare l'indirizzo: quello vero, che il testo può non dire.
 */
export class Link implements ITerminalAddon {
  private readonly indirizzo = document.createElement("div");
  private premuto?: MouseEvent;
  private readonly alPremuto = (evento: MouseEvent) => (this.premuto = evento);

  constructor(private readonly contenitore: HTMLElement) {
    this.indirizzo.className = "indirizzo-link";
    this.indirizzo.hidden = true;
    contenitore.append(this.indirizzo);
    contenitore.addEventListener("mousedown", this.alPremuto, true);
  }

  activate(terminale: Terminal): void {
    const activate = (evento: MouseEvent, url: string) => this.apri(terminale, evento, url);
    const hover = (_: MouseEvent, url: string) => {
      this.indirizzo.textContent = url;
      this.indirizzo.hidden = false;
    };
    const leave = () => (this.indirizzo.hidden = true);
    // Senza, xterm.js chiede conferma e poi usa window.open, che qui non apre nulla.
    terminale.options.linkHandler = { activate, hover, leave };
    terminale.loadAddon(new WebLinksAddon(activate, { hover, leave }));
  }

  dispose(): void {
    this.contenitore.removeEventListener("mousedown", this.alPremuto, true);
    this.indirizzo.remove();
  }

  private apri(terminale: Terminal, evento: MouseEvent, url: string): void {
    const { premuto } = this;
    if (evento.button !== 0 || premuto?.button !== 0) return;
    const spostamento = Math.hypot(
      evento.clientX - premuto.clientX,
      evento.clientY - premuto.clientY,
    );
    if (spostamento > TOLLERANZA) return;
    // I programmi che usano il mouse, come Claude Code, ricevono anche loro il
    // Ctrl+clic e aprono il link da sé: si aprirebbe due volte.
    if (evento.ctrlKey && terminale.modes.mouseTrackingMode !== "none") return;
    invoke("apri_link", { url }).catch((errore) =>
      avvisa(t("Link non aperto: {errore}.", { errore: String(errore) })),
    );
  }
}
