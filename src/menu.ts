export interface Voce {
  nome: string;
  attiva: boolean;
  azione: () => void;
  /** La scorciatoia, mostrata a destra per impararla. */
  scorciatoia?: string;
}

/** `null` è una linea che separa i gruppi di voci. */
export type Voci = (Voce | null)[];

let aperto: (() => void) | undefined;

/** Mostra un menu nel punto indicato; si chiude con un clic o con Esc. */
export function mostraMenu(x: number, y: number, voci: Voci): void {
  aperto?.();
  const menu = document.createElement("div");
  menu.className = "menu";
  menu.role = "menu";

  for (const voce of voci) {
    if (!voce) {
      const linea = document.createElement("hr");
      linea.role = "separator";
      menu.append(linea);
      continue;
    }
    const { nome, attiva, azione, scorciatoia } = voce;
    const pulsante = document.createElement("button");
    const testo = document.createElement("span");
    testo.textContent = nome;
    pulsante.append(testo);
    if (scorciatoia) {
      const tasti = document.createElement("kbd");
      tasti.textContent = scorciatoia;
      pulsante.append(tasti);
    }
    pulsante.disabled = !attiva;
    pulsante.role = "menuitem";
    pulsante.onclick = () => {
      chiudi();
      azione();
    };
    menu.append(pulsante);
  }
  // Il fuoco resta al terminale.
  menu.onmousedown = (evento) => evento.preventDefault();
  document.body.append(menu);

  // Dentro la finestra anche vicino ai bordi.
  const { width, height } = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x, innerWidth - width)}px`;
  menu.style.top = `${Math.min(y, innerHeight - height)}px`;

  const fuori = (evento: Event) => {
    if (!menu.contains(evento.target as Node)) chiudi();
  };
  const esc = (evento: KeyboardEvent) => {
    if (evento.key !== "Escape") return;
    evento.preventDefault();
    evento.stopPropagation();
    chiudi();
  };
  function chiudi() {
    menu.remove();
    removeEventListener("pointerdown", fuori, true);
    removeEventListener("keydown", esc, true);
    removeEventListener("blur", chiudi);
    aperto = undefined;
  }
  addEventListener("pointerdown", fuori, true);
  addEventListener("keydown", esc, true);
  addEventListener("blur", chiudi);
  aperto = chiudi;
}

/** Mostra per qualche secondo un breve messaggio in basso nella finestra. */
export function avvisa(testo: string): void {
  const avviso = document.createElement("div");
  avviso.className = "avviso";
  avviso.role = "status";
  avviso.textContent = testo;
  document.body.append(avviso);
  setTimeout(() => avviso.remove(), 5000);
}
