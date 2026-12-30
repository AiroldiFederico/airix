import { invoke } from "@tauri-apps/api/core";
import type { ITerminalOptions } from "@xterm/xterm";
import { cercaOra, controlloAttivo, impostaControllo } from "./aggiornamenti";
import { finestrella } from "./finestrella";
import { avvisa } from "./menu";
import { alternaNotifiche, notificheAttive } from "./notifiche";
import { alternaPin, osservaPin, pinAttivo } from "./pin";
import { elencaProfili, nomeProfilo, type Profilo } from "./profili";
import { MODI, osservaSchede, scegliSchede, schedeCorrenti, type Schede } from "./schede";
import { impostaTendina, tendinaAttiva } from "./tendina";
import {
  TEMI,
  nomeTema,
  osservaTema,
  scegliSchema,
  scegliTema,
  schemaScelto,
  temaCorrente,
} from "./temi";
import { LINGUE, linguaCorrente, scegliLingua, t, type Testo } from "./lingua";

type Cursore = "block" | "bar" | "underline";

/** L'aspetto dei terminali, uguale per tutti i pannelli. */
export interface Preferenze {
  carattere: string;
  dimensione: number;
  interlinea: number;
  cursore: Cursore;
  lampeggia: boolean;
  storico: number;
  /** Nei pannelli senza badge, la shell o la macchina remota come badge. */
  badgeAutomatico: boolean;
  /** La shell in cui si aprono i segnalibri scelti dall'icona accanto all'orologio. */
  shellIcona: Profilo;
  /** Prima di chiudere un pannello, una sessione o la finestra con delle shell. */
  confermaChiusura: boolean;
}

const PREDEFINITE: Preferenze = {
  carattere: "Cascadia Mono",
  dimensione: 14,
  interlinea: 1,
  cursore: "block",
  lampeggia: true,
  storico: 1000,
  badgeAutomatico: true,
  shellIcona: { tipo: "powershell" },
  confermaChiusura: true,
};

/**
 * I caratteri a spaziatura fissa installati in Windows, in ordine alfabetico.
 * I nomi li dà Rust dal registro; qui si tengono quelli che il WebView sa
 * usare (il testo cambia larghezza rispetto ai caratteri di riserva) e in cui
 * una "i" è larga quanto una "W".
 */
export async function caratteriInstallati(): Promise<string[]> {
  const nomi = await invoke<string[]>("caratteri_installati").catch(() => []);
  const contesto = document.createElement("canvas").getContext("2d")!;
  const larghezza = (carattere: string, testo = "mmmmmmmmmmlli10OOW@") => {
    contesto.font = `72px ${carattere}`;
    return contesto.measureText(testo).width;
  };
  const riserve = ["monospace", "sans-serif", "serif"];
  const basi = riserve.map((riserva) => larghezza(riserva));
  // Simboli al posto delle lettere, o estensioni per i soli ideogrammi rari.
  const inutili = /wingdings|webdings|symbol|marlett|mdl2|icons|-Ext[A-Z]$/i;
  return nomi.filter((nome) => {
    if (inutili.test(nome)) return false;
    const famiglia = `"${nome}", sans-serif`;
    const esiste = riserve.some(
      (riserva, indice) => larghezza(`"${nome}", ${riserva}`) !== basi[indice],
    );
    return esiste && larghezza(famiglia, "iiiiiiiiii") === larghezza(famiglia, "WWWWWWWWWW");
  });
}
const CURSORI: { cursore: Cursore; nome: Testo }[] = [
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
  // Cambiata la lingua si riapre, tradotta; chi l'ha aperta aspetta l'ultima.
  while ((await apriPreferenze()) === "lingua");
}

async function apriPreferenze(): Promise<"lingua" | null> {
  // Solo i caratteri installati: niente nomi scritti a mano che non esistono.
  const [installati, profili] = await Promise.all([caratteriInstallati(), elencaProfili()]);
  return finestrella<"lingua">(t("Preferenze"), (finestra, fine) => {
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
      return elenco;
    };
    const numero = (nome: string, chiave: keyof typeof LIMITI, passo: number) => {
      const campo = document.createElement("input");
      campo.type = "number";
      [campo.min, campo.max] = LIMITI[chiave].map(String);
      campo.step = String(passo);
      campo.onchange = () => cambia({ [chiave]: Number(campo.value) || PREDEFINITE[chiave] });
      riga(nome, campo, () => (campo.value = String(correnti[chiave])));
    };

    scelta(
      t("Lingua"),
      LINGUE.map(({ lingua, nome }) => ({ valore: lingua, nome })),
      linguaCorrente,
      (lingua) =>
        void scegliLingua(lingua)
          .then(() => fine("lingua"))
          .catch((errore) => {
            rileggiTutto();
            avvisa(t("Lingua non cambiata: {errore}.", { errore: String(errore) }));
          }),
    );
    const caratteri = scelta(
      t("Carattere"),
      // Uno scelto prima e non più installato resta nell'elenco, segnalato.
      [...new Set([correnti.carattere, ...installati])].sort((a, b) => a.localeCompare(b)).map((nome) => ({
        valore: nome,
        nome: installati.includes(nome) ? nome : t("{nome} (non installato)", { nome }),
      })),
      () => correnti.carattere,
      (carattere) => cambia({ carattere }),
    );
    // Ogni voce scritta nel suo carattere, per vederlo prima di sceglierlo.
    for (const voce of caratteri.options) voce.style.fontFamily = `"${voce.value}", monospace`;
    numero(t("Dimensione del testo"), "dimensione", 1);
    numero(t("Interlinea"), "interlinea", 0.1);
    scelta(
      t("Cursore"),
      CURSORI.map(({ cursore, nome }) => ({ valore: cursore, nome: t(nome) })),
      () => correnti.cursore,
      (cursore) => cambia({ cursore }),
    );
    const lampeggia = document.createElement("input");
    lampeggia.type = "checkbox";
    lampeggia.onchange = () => cambia({ lampeggia: lampeggia.checked });
    riga(t("Cursore lampeggiante"), lampeggia, () => (lampeggia.checked = correnti.lampeggia));
    numero(t("Righe di storico"), "storico", 1000);
    const automatico = document.createElement("input");
    automatico.type = "checkbox";
    automatico.onchange = () => cambia({ badgeAutomatico: automatico.checked });
    riga(
      t("Mostra la shell o la macchina nel pannello"),
      automatico,
      () => (automatico.checked = correnti.badgeAutomatico),
    );
    scelta(
      t("Tema"),
      TEMI.map(({ nome }) => ({ valore: nome, nome: nomeTema(nome) })),
      () => temaCorrente().nome,
      (nome) => scegliTema(TEMI.find((tema) => tema.nome === nome)!),
    );
    scelta(
      t("Schema colori del terminale"),
      [
        { valore: "", nome: t("Come il tema") },
        ...TEMI.map(({ nome }) => ({ valore: nome, nome: nomeTema(nome) })),
      ],
      () => schemaScelto() ?? "",
      (nome) => scegliSchema(nome || null),
    );
    scelta(
      t("Schede"),
      MODI.map(({ modo, nome }) => ({ valore: modo, nome: t(nome) })),
      schedeCorrenti,
      (modo: Schede) => scegliSchede(modo),
    );

    // Una distribuzione scelta prima e poi tolta resta nell'elenco, segnalata.
    const nomiShell = profili.map(nomeProfilo);
    const shellScelta = nomeProfilo(correnti.shellIcona);
    scelta(
      t("Shell dei segnalibri aperti dall'icona"),
      [...new Set([...nomiShell, shellScelta])].map((nome) => ({
        valore: nome,
        nome: nomiShell.includes(nome) ? nome : t("{nome} (non installata)", { nome }),
      })),
      () => nomeProfilo(correnti.shellIcona),
      (nome) => {
        const shellIcona = profili.find((profilo) => nomeProfilo(profilo) === nome);
        if (shellIcona) cambia({ shellIcona });
      },
    );

    const interruttore = (
      nome: string,
      attivo: () => boolean,
      alterna: () => unknown,
      disponibile = () => true,
    ) => {
      const casella = document.createElement("input");
      casella.type = "checkbox";
      // Dopo, si rileggono tutti: l'azione può non riuscire o cambiarne altri.
      casella.onchange = () => void Promise.resolve(alterna()).finally(rileggiTutto);
      riga(nome, casella, () => {
        casella.checked = attivo();
        casella.disabled = !disponibile();
      });
    };
    // La tendina è già sempre in primo piano.
    interruttore(
      t("Sempre in primo piano (Ctrl+Alt+P)"),
      () => pinAttivo() || tendinaAttiva(),
      alternaPin,
      () => !tendinaAttiva(),
    );
    interruttore(t("Finestra a tendina (Win+\\)"), tendinaAttiva, () =>
      impostaTendina(!tendinaAttiva()),
    );
    interruttore(t("Notifiche a fine comando"), notificheAttive, alternaNotifiche);
    interruttore(
      t("Chiedi conferma prima di chiudere"),
      () => correnti.confermaChiusura,
      () => cambia({ confermaChiusura: !correnti.confermaChiusura }),
    );

    // Le stesse scelte cambiano anche da fuori: Ctrl+rotella, Ctrl+Alt+P.
    function rileggiTutto() {
      for (const rileggi of aggiorna) rileggi();
    }
    const smetti = [
      osservaPreferenze(rileggiTutto),
      osservaTema(rileggiTutto),
      osservaSchede(rileggiTutto),
      osservaPin(rileggiTutto),
    ];
    new MutationObserver((_, osservatore) => {
      if (finestra.isConnected) return;
      smetti.forEach((fine) => fine());
      osservatore.disconnect();
    }).observe(document.body, { childList: true });

    const ripristina = document.createElement("button");
    ripristina.className = "nuovo";
    ripristina.textContent = t("Ripristina carattere, cursore e storico");
    ripristina.onclick = () => {
      const { badgeAutomatico, shellIcona, confermaChiusura } = correnti;
      cambia({ ...PREDEFINITE, badgeAutomatico, shellIcona, confermaChiusura });
    };
    const nota = document.createElement("p");
    nota.textContent =
      t("Le modifiche si vedono subito · Esc chiude · Ctrl+rotella cambia la dimensione");
    const controlla = document.createElement("input");
    controlla.type = "checkbox";
    controlla.onchange = () => impostaControllo(controlla.checked);
    riga(t("Cerca aggiornamenti all'avvio"), controlla, () => (controlla.checked = controlloAttivo()));
    const cerca = document.createElement("button");
    cerca.className = "nuovo";
    cerca.textContent = t("Cerca aggiornamenti ora");
    cerca.onclick = () => {
      finestra.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      void cercaOra();
    };
    finestra.append(griglia, ripristina, cerca, nota);
    griglia.querySelector("select")!.focus();
  });
}
