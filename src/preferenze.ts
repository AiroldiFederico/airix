import type { ITerminalOptions } from "@xterm/xterm";
import { cercaOra, controlloAttivo, impostaControllo } from "./aggiornamenti";
import { finestrella } from "./finestrella";
import { MODI, osservaSchede, scegliSchede, schedeCorrenti, type Schede } from "./schede";
import {
  TEMI,
  osservaTema,
  scegliSchema,
  scegliTema,
  schemaScelto,
  temaCorrente,
} from "./temi";

type Cursore = "block" | "bar" | "underline";

/** L'aspetto dei terminali, uguale per tutti i pannelli. */
export interface Preferenze {
  carattere: string;
  dimensione: number;
  interlinea: number;
  cursore: Cursore;
  lampeggia: boolean;
  storico: number;
}

const PREDEFINITE: Preferenze = {
  carattere: "Cascadia Mono",
  dimensione: 14,
  interlinea: 1,
  cursore: "block",
  lampeggia: true,
  storico: 1000,
};

/** Caratteri a spaziatura fissa diffusi: si propongono quelli installati. */
const CANDIDATI = [
  "Cascadia Mono",
  "Cascadia Code",
  "CaskaydiaCove Nerd Font",
  "CaskaydiaMono Nerd Font",
  "Consolas",
  "Lucida Console",
  "Courier New",
  "JetBrains Mono",
  "JetBrainsMono Nerd Font",
  "Fira Code",
  "FiraCode Nerd Font",
  "Fira Mono",
  "Hack",
  "Hack Nerd Font",
  "MesloLGS NF",
  "Source Code Pro",
  "IBM Plex Mono",
  "Iosevka",
  "Ubuntu Mono",
  "Roboto Mono",
  "DejaVu Sans Mono",
  "Inconsolata",
  "Victor Mono",
];

/**
 * I candidati installati in Windows. Un carattere c'è se un testo scritto con
 * lui ha una larghezza diversa da quella dei caratteri di riserva.
 */
export function caratteriInstallati(): string[] {
  const contesto = document.createElement("canvas").getContext("2d")!;
  const larghezza = (carattere: string) => {
    contesto.font = `72px ${carattere}`;
    return contesto.measureText("mmmmmmmmmmlli10OOW@").width;
  };
  const riserve = ["monospace", "sans-serif", "serif"];
  const basi = riserve.map(larghezza);
  return CANDIDATI.filter((nome) =>
    riserve.some((riserva, indice) => larghezza(`"${nome}", ${riserva}`) !== basi[indice]),
  );
}
const CURSORI: { cursore: Cursore; nome: string }[] = [
  { cursore: "block", nome: "Blocco" },
  { cursore: "bar", nome: "Barra" },
  { cursore: "underline", nome: "Sottolineato" },
];
const LIMITI = {
  dimensione: [8, 32],
  interlinea: [1, 2],
  storico: [100, 100_000],
} as const;

const CHIAVE = "airix.preferenze";
let correnti: Preferenze = { ...PREDEFINITE, ...leggi() };
const osservatori = new Set<() => void>();

function leggi(): Partial<Preferenze> {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE) ?? "{}");
  } catch {
    return {};
  }
}

const limita = (chiave: keyof typeof LIMITI, valore: number) =>
  Math.min(Math.max(valore, LIMITI[chiave][0]), LIMITI[chiave][1]);

export const preferenze = (): Preferenze => correnti;

/** Cambia alcune preferenze, le applica subito a tutti i terminali e le ricorda. */
export function cambia(nuove: Partial<Preferenze>): void {
  correnti = { ...correnti, ...nuove };
  correnti.dimensione = limita("dimensione", correnti.dimensione);
  correnti.interlinea = limita("interlinea", correnti.interlinea);
  correnti.storico = limita("storico", Math.round(correnti.storico));
  localStorage.setItem(CHIAVE, JSON.stringify(correnti));
  for (const osservatore of osservatori) osservatore();
}

/** Avvisa a ogni cambio; la funzione restituita smette. */
export function osservaPreferenze(osservatore: () => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}

/** Ingrandisce (1) o rimpicciolisce (-1) il testo; 0 torna alla dimensione predefinita. */
export function zoom(passo: -1 | 0 | 1): void {
  cambia({ dimensione: passo === 0 ? PREDEFINITE.dimensione : correnti.dimensione + passo });
}

/** Le opzioni di xterm.js che vengono dalle preferenze. */
export function opzioniTerminale(): ITerminalOptions {
  const { carattere, dimensione, interlinea, cursore, lampeggia, storico } = correnti;
  return {
    fontFamily: `"${carattere}", Consolas, monospace`,
    fontSize: dimensione,
    lineHeight: interlinea,
    cursorStyle: cursore,
    cursorBlink: lampeggia,
    scrollback: storico,
  };
}
/** La finestra delle preferenze: ogni modifica si applica subito. */
export async function mostraPreferenze(): Promise<void> {
  await finestrella<never>("Preferenze", (finestra) => {
    finestra.classList.add("preferenze");
    const griglia = document.createElement("div");
    griglia.className = "griglia";
    // Ogni controllo sa rimettersi in pari, se la scelta cambia da fuori.
    const aggiorna: (() => void)[] = [];
    const riga = (nome: string, controllo: HTMLElement, rileggi: () => void) => {
      const etichetta = document.createElement("label");
      etichetta.textContent = nome;
      griglia.append(etichetta, controllo);
      aggiorna.push(rileggi);
      rileggi();
    };
    const scelta = <T extends string>(
      nome: string,
      voci: { valore: T; nome: string }[],
      attuale: () => T,
      scegli: (valore: T) => void,
    ) => {
      const elenco = document.createElement("select");
      for (const voce of voci) elenco.add(new Option(voce.nome, voce.valore));
      elenco.onchange = () => scegli(elenco.value as T);
      riga(nome, elenco, () => (elenco.value = attuale()));
    };
    const numero = (nome: string, chiave: keyof typeof LIMITI, passo: number) => {
      const campo = document.createElement("input");
      campo.type = "number";
      [campo.min, campo.max] = LIMITI[chiave].map(String);
      campo.step = String(passo);
      campo.onchange = () => cambia({ [chiave]: Number(campo.value) || PREDEFINITE[chiave] });
      riga(nome, campo, () => (campo.value = String(correnti[chiave])));
    };

    const carattere = document.createElement("input");
    carattere.type = "text";
    carattere.spellcheck = false;
    carattere.placeholder = "Nome del carattere";
    carattere.setAttribute("list", "airix-caratteri");
    const suggeriti = document.createElement("datalist");
    suggeriti.id = "airix-caratteri";
    for (const nome of caratteriInstallati()) suggeriti.append(new Option(nome));
    finestra.append(suggeriti);
    carattere.onchange = () => {
      const nome = carattere.value.trim();
      if (nome) cambia({ carattere: nome });
    };
    riga("Carattere", carattere, () => (carattere.value = correnti.carattere));
    numero("Dimensione del testo", "dimensione", 1);
    numero("Interlinea", "interlinea", 0.1);
    scelta(
      "Cursore",
      CURSORI.map(({ cursore, nome }) => ({ valore: cursore, nome })),
      () => correnti.cursore,
      (cursore) => cambia({ cursore }),
    );
    const lampeggia = document.createElement("input");
    lampeggia.type = "checkbox";
    lampeggia.onchange = () => cambia({ lampeggia: lampeggia.checked });
    riga("Cursore lampeggiante", lampeggia, () => (lampeggia.checked = correnti.lampeggia));
    numero("Righe di storico", "storico", 1000);
    scelta(
      "Tema",
      TEMI.map(({ nome }) => ({ valore: nome, nome })),
      () => temaCorrente().nome,
      (nome) => scegliTema(TEMI.find((tema) => tema.nome === nome)!),
    );
    scelta(
      "Schema colori del terminale",
      [
        { valore: "", nome: "Come il tema" },
        ...TEMI.map(({ nome }) => ({ valore: nome, nome })),
      ],
      () => schemaScelto() ?? "",
      (nome) => scegliSchema(nome || null),
    );
    scelta(
      "Schede",
      MODI.map(({ modo, nome }) => ({ valore: modo, nome })),
      schedeCorrenti,
      (modo: Schede) => scegliSchede(modo),
    );

    // Le stesse scelte cambiano anche da fuori: Ctrl+rotella, clic destro.
    const rileggiTutto = () => aggiorna.forEach((rileggi) => rileggi());
    const smetti = [
      osservaPreferenze(rileggiTutto),
      osservaTema(rileggiTutto),
      osservaSchede(rileggiTutto),
    ];
    new MutationObserver((_, osservatore) => {
      if (finestra.isConnected) return;
      smetti.forEach((fine) => fine());
      osservatore.disconnect();
    }).observe(document.body, { childList: true });

    const ripristina = document.createElement("button");
    ripristina.className = "nuovo";
    ripristina.textContent = "Ripristina carattere, cursore e storico";
    ripristina.onclick = () => cambia(PREDEFINITE);
    const nota = document.createElement("p");
    nota.textContent =
      "Le modifiche si vedono subito · Esc chiude · Ctrl+rotella cambia la dimensione";
    const controlla = document.createElement("input");
    controlla.type = "checkbox";
    controlla.onchange = () => impostaControllo(controlla.checked);
    riga("Cerca aggiornamenti all'avvio", controlla, () => (controlla.checked = controlloAttivo()));
    const cerca = document.createElement("button");
    cerca.className = "nuovo";
    cerca.textContent = "Cerca aggiornamenti ora";
    cerca.onclick = () => {
      finestra.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      void cercaOra();
    };
    finestra.append(griglia, ripristina, cerca, nota);
    griglia.querySelector("select")!.focus();
  });
}
