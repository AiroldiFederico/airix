import { invoke } from "@tauri-apps/api/core";

/** Una shell che si può aprire. Corrisponde a `Profilo` in profili.rs. */
export type Profilo =
  | { tipo: "powershell" }
  | { tipo: "wsl"; distribuzione: string };

export const elencaProfili = () => invoke<Profilo[]>("elenca_profili");

/** Il nome con cui la shell si mostra: nell'elenco, nelle schede, nel badge. */
export const nomeProfilo = (profilo: Profilo): string =>
  profilo.tipo === "wsl" ? profilo.distribuzione : "PowerShell";
const nome = nomeProfilo;

/** Il nome di questo computer, in minuscolo; vuoto se Windows non lo dice. */
export const computer: Promise<string> = invoke<string>("nome_computer")
  .then((nome) => nome.toLowerCase())
  .catch(() => "");

/** Mostra l'elenco dei profili e restituisce quello scelto. Con `fuoco` il primo prende la tastiera. */
export function scegliProfilo(
  contenitore: HTMLElement,
  profili: Profilo[],
  fuoco = true,
): Promise<Profilo> {
  return new Promise((scelto) => {
    const menu = document.createElement("div");
    menu.className = "profili";

    const pulsanti = profili.map((profilo) => {
      const pulsante = document.createElement("button");
      pulsante.textContent = nome(profilo);
      pulsante.onclick = () => {
        menu.remove();
        scelto(profilo);
      };
      return pulsante;
    });

    menu.onkeydown = (evento) => {
      const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
      if (!passo) return;
      evento.preventDefault();
      const attuale = pulsanti.indexOf(document.activeElement as HTMLButtonElement);
      pulsanti.at((attuale + passo) % pulsanti.length)?.focus();
    };

    menu.append(...pulsanti);
    contenitore.append(menu);
    if (fuoco) pulsanti[0]?.focus();
  });
}
