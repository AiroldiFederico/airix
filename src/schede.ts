import type { Testo } from "./lingua";

/** Dove si vedono le sessioni: da nessuna parte, in alto nella barra del titolo o a sinistra. */
export type Schede = "nessuna" | "alto" | "sinistra";

export const MODI: { modo: Schede; nome: Testo }[] = [
  { modo: "nessuna", nome: "Nessuna scheda" },
  { modo: "alto", nome: "Schede in alto" },
  { modo: "sinistra", nome: "Schede a sinistra" },
];

const CHIAVE = "airix.schede";
let corrente: Schede =
  MODI.find(({ modo }) => modo === localStorage.getItem(CHIAVE))?.modo ?? "alto";
const osservatori = new Set<(modo: Schede) => void>();

export const schedeCorrenti = (): Schede => corrente;

/** Cambia dove si vedono le sessioni e lo ricorda per le prossime aperture. */
export function scegliSchede(modo: Schede): void {
  corrente = modo;
  localStorage.setItem(CHIAVE, modo);
  for (const osservatore of osservatori) osservatore(modo);
}

export function osservaSchede(osservatore: (modo: Schede) => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}
