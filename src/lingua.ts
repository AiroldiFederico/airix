import { invoke } from "@tauri-apps/api/core";
import { TESTI } from "./testi";

export type Lingua = "it" | "en" | "fr" | "es";

/** Un testo dell'interfaccia: si scrive in italiano, e `t` lo traduce. */
export type Testo = keyof typeof TESTI;

/** Le lingue, ciascuna con il suo nome. */
export const LINGUE: { lingua: Lingua; nome: string }[] = [
  { lingua: "it", nome: "Italiano" },
  { lingua: "en", nome: "English" },
  { lingua: "fr", nome: "Français" },
  { lingua: "es", nome: "Español" },
];

/** Dove sta ogni traduzione in `TESTI`; l'italiano è la chiave. */
const POSTO = { en: 0, fr: 1, es: 2 } as const;

declare global {
  interface Window {
    /** La scrive lingua.rs prima che la pagina parta: la scelta dell'installer o delle preferenze. */
    AIRIX_LINGUA?: Lingua;
  }
}

let corrente: Lingua = LINGUE.find(({ lingua }) => lingua === window.AIRIX_LINGUA)?.lingua ?? "it";
document.documentElement.lang = corrente;
const osservatori = new Set<() => void>();

export const linguaCorrente = (): Lingua => corrente;

/** `testo` nella lingua scelta, con ogni `{nome}` sostituito dal suo valore. */
export function t(testo: Testo, valori: Record<string, string | number> = {}): string {
  const tradotto = corrente === "it" ? testo : TESTI[testo][POSTO[corrente]];
  return tradotto.replace(/\{(\w+)\}/g, (tutto, nome) => String(valori[nome] ?? tutto));
}

/** Avvisa a ogni cambio di lingua; la funzione restituita smette. */
export function osservaLingua(osservatore: () => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}

const ATTRIBUTI = ["testo", "title", "aria-label", "placeholder", "data-vuoto"] as const;
type Attributo = (typeof ATTRIBUTI)[number];

/**
 * Scrive i testi di un elemento che resta sullo schermo e ne ricorda le chiavi:
 * cambiando lingua si riscrivono da soli. Menu e finestrelle, che si ricreano a
 * ogni apertura, usano `t`.
 */
export function etichetta(elemento: HTMLElement, testi: Partial<Record<Attributo, Testo>>): void {
  for (const attributo of ATTRIBUTI) {
    const testo = testi[attributo];
    if (!testo) continue;
    elemento.setAttribute(`data-t-${attributo}`, testo);
    scrivi(elemento, attributo, testo);
  }
}

function scrivi(elemento: Element, attributo: Attributo, testo: Testo): void {
  if (attributo === "testo") elemento.textContent = t(testo);
  else elemento.setAttribute(attributo, t(testo));
}

/** Cambia lingua subito, senza toccare le shell, e la ricorda per le prossime aperture. */
export async function scegliLingua(lingua: Lingua): Promise<void> {
  await invoke("imposta_lingua", { lingua });
  corrente = lingua;
  document.documentElement.lang = lingua;
  for (const attributo of ATTRIBUTI)
    for (const elemento of document.querySelectorAll(`[data-t-${attributo}]`))
      scrivi(elemento, attributo, elemento.getAttribute(`data-t-${attributo}`) as Testo);
  for (const osservatore of osservatori) osservatore();
}
