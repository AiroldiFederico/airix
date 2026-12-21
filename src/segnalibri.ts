import { finestrella } from "./finestrella";

export type Tipo = "cartella" | "comando" | "connessione";

/** Una cosa usata spesso, salvata con un nome: dove andare o cosa eseguire. */
export interface Segnalibro {
  nome: string;
  tipo: Tipo;
  /** La cartella, il comando o il comando di connessione (`ssh …`). */
  valore: string;
  /** Il gruppo in cui sta nella barra laterale; senza, sta in cima. */
  gruppo?: string;
}

const TIPI: { tipo: Tipo; nome: string; segno: string; esempio: string }[] = [
  { tipo: "cartella", nome: "Cartella", segno: "▸", esempio: "C:\\Progetti\\airix" },
  { tipo: "comando", nome: "Comando", segno: "$", esempio: "Get-Content app.log -Wait" },
  { tipo: "connessione", nome: "Connessione", segno: "⇄", esempio: "ssh utente@server" },
];

export const segnoDi = (tipo: Tipo): string =>
  TIPI.find((voce) => voce.tipo === tipo)!.segno;

const CHIAVE = "airix.segnalibri";
const CHIAVE_GRUPPI = "airix.gruppi";
const osservatori = new Set<() => void>();

function leggi<T>(chiave: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(chiave) ?? "[]");
  } catch {
    return [];
  }
}

/** I segnalibri nell'ordine in cui stanno nella barra. */
export const tutti = (): Segnalibro[] => leggi<Segnalibro>(CHIAVE);

/** I gruppi, anche vuoti, nell'ordine in cui stanno nella barra. */
export function gruppi(): string[] {
  const elenco = leggi<string>(CHIAVE_GRUPPI);
  for (const { gruppo } of tutti())
    if (gruppo && !elenco.includes(gruppo)) elenco.push(gruppo);
  return elenco;
}

function salva(segnalibri: Segnalibro[], elencoGruppi = gruppi()): void {
  localStorage.setItem(CHIAVE, JSON.stringify(segnalibri));
  localStorage.setItem(CHIAVE_GRUPPI, JSON.stringify(elencoGruppi));
  for (const osservatore of osservatori) osservatore();
}

/** Avvisa a ogni cambio di segnalibri o gruppi. */
export function osservaSegnalibri(osservatore: () => void): void {
  osservatori.add(osservatore);
}

/**
 * Salva `segnalibro` al posto di quello chiamato `vecchio` (o di uno con lo
 * stesso nome), nella stessa posizione; se è nuovo, in fondo.
 */
export function salvaSegnalibro(segnalibro: Segnalibro, vecchio = segnalibro.nome): void {
  const elenco = tutti().filter(
    ({ nome }) => nome === vecchio || nome !== segnalibro.nome,
  );
  const posto = elenco.findIndex(({ nome }) => nome === vecchio);
  if (posto >= 0) elenco[posto] = segnalibro;
  else elenco.push(segnalibro);
  salva(elenco);
}

export function eliminaSegnalibro(nome: string): void {
  salva(tutti().filter((segnalibro) => segnalibro.nome !== nome));
}

/** Sposta un segnalibro in `gruppo`, prima di `prima` o in fondo al gruppo. */
export function spostaSegnalibro(nome: string, gruppo?: string, prima?: string): void {
  const elenco = tutti();
  const segnalibro = elenco.find((voce) => voce.nome === nome);
  if (!segnalibro || nome === prima) return;
  const resto = elenco.filter((voce) => voce !== segnalibro);
  const spostato = { ...segnalibro, gruppo: gruppo || undefined };
  let posto = resto.findIndex((voce) => voce.nome === prima);
  if (posto < 0) {
    // In fondo al gruppo: dopo il suo ultimo segnalibro.
    const ultimo = resto.findLastIndex((voce) => (voce.gruppo ?? "") === (gruppo ?? ""));
    posto = ultimo < 0 ? resto.length : ultimo + 1;
  }
  resto.splice(posto, 0, spostato);
  salva(resto);
}

export function aggiungiGruppo(nome: string): void {
  if (!gruppi().includes(nome)) salva(tutti(), [...gruppi(), nome]);
}

export function rinominaGruppo(vecchio: string, nuovo: string): void {
  if (!nuovo || vecchio === nuovo) return;
  const elencoGruppi = gruppi()
    .map((nome) => (nome === vecchio ? nuovo : nome))
    .filter((nome, indice, elenco) => elenco.indexOf(nome) === indice);
  salva(
    tutti().map((segnalibro) =>
      segnalibro.gruppo === vecchio ? { ...segnalibro, gruppo: nuovo } : segnalibro,
    ),
    elencoGruppi,
  );
}

/** Toglie il gruppo; i suoi segnalibri restano, senza gruppo. */
export function eliminaGruppo(nome: string): void {
  salva(
    tutti().map((segnalibro) =>
      segnalibro.gruppo === nome ? { ...segnalibro, gruppo: undefined } : segnalibro,
    ),
    gruppi().filter((gruppo) => gruppo !== nome),
  );
}

/** Ciò che va scritto nella shell per usare il segnalibro. */
export function testoDa({ tipo, valore }: Segnalibro, esegui: boolean): string {
  // Le virgolette doppie vanno bene sia in PowerShell sia in bash.
  const testo = tipo === "cartella" ? `cd "${valore}"` : valore;
  return esegui ? `${testo}\r` : testo;
}

/** Scelta fatta nell'elenco: quale segnalibro, e se eseguirlo subito. */
export interface Scelta {
  segnalibro: Segnalibro;
  esegui: boolean;
}

/**
 * L'elenco dei segnalibri, filtrato da quello che si scrive in alto. Invio usa
 * il segnalibro, Maiusc+Invio lo scrive senza eseguirlo, Canc lo elimina,
 * Ctrl+N ne aggiunge uno. `cartella` è proposta per un segnalibro nuovo.
 */
export async function scegliSegnalibro(cartella?: string): Promise<Scelta | null> {
  for (;;) {
    const scelta = await elenco();
    if (scelta !== "nuovo") return scelta;
    const nuovo = await chiediSegnalibro({ cartella });
    if (nuovo) salvaSegnalibro(nuovo);
  }
}

function elenco(): Promise<Scelta | "nuovo" | null> {
  return finestrella<Scelta | "nuovo">("Segnalibri", (finestra, fine) => {
    const filtro = document.createElement("input");
    filtro.type = "text";
    filtro.placeholder = "Cerca…";
    filtro.spellcheck = false;
    filtro.setAttribute("aria-label", "Cerca nei segnalibri");
    const lista = document.createElement("div");
    lista.className = "elenco";
    const nuovo = document.createElement("button");
    nuovo.className = "nuovo";
    nuovo.textContent = "+ Nuovo segnalibro";
    nuovo.onclick = () => fine("nuovo");
    const nota = document.createElement("p");
    finestra.append(filtro, lista, nuovo, nota);

    let visibili: Segnalibro[] = [];
    let scelto = 0;
    const mostra = () => {
      const cerca = filtro.value.trim().toLowerCase();
      visibili = tutti()
        .filter(({ nome, valore }) =>
          `${nome} ${valore}`.toLowerCase().includes(cerca),
        )
        .sort((a, b) => a.nome.localeCompare(b.nome));
      scelto = Math.min(scelto, Math.max(visibili.length - 1, 0));
      lista.replaceChildren(
        ...visibili.map((segnalibro, indice) => {
          const voce = document.createElement("button");
          voce.className = "segnalibro";
          voce.ariaSelected = String(indice === scelto);
          const { segno } = TIPI.find(({ tipo }) => tipo === segnalibro.tipo)!;
          const titolo = document.createElement("span");
          titolo.textContent = `${segno}  ${segnalibro.nome}`;
          const valore = document.createElement("small");
          valore.textContent = segnalibro.valore;
          voce.append(titolo, valore);
          voce.onmousedown = (evento) => evento.preventDefault();
          voce.onclick = (evento) => fine({ segnalibro, esegui: !evento.shiftKey });
          return voce;
        }),
      );
      lista.children[scelto]?.scrollIntoView({ block: "nearest" });
      nota.textContent = tutti().length
        ? "Invio usa · Maiusc+Invio scrive senza eseguire · Canc elimina · Ctrl+N nuovo"
        : "Nessun segnalibro: Ctrl+N o il pulsante qui sopra per aggiungerne uno.";
    };

    filtro.oninput = () => {
      scelto = 0;
      mostra();
    };
    filtro.onkeydown = (evento) => {
      const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
      if (passo && visibili.length) {
        evento.preventDefault();
        scelto = (scelto + passo + visibili.length) % visibili.length;
        mostra();
      } else if (evento.key === "Enter" && visibili[scelto]) {
        evento.preventDefault();
        fine({ segnalibro: visibili[scelto], esegui: !evento.shiftKey });
      } else if (evento.key === "Delete" && visibili[scelto] && !filtro.value) {
        // Con del testo nel campo, Canc cancella il testo.
        evento.preventDefault();
        const via = visibili[scelto];
        eliminaSegnalibro(via.nome);
        mostra();
      } else if (evento.key === "n" && evento.ctrlKey) {
        evento.preventDefault();
        fine("nuovo");
      }
    };
    mostra();
    filtro.focus();
  });
}


/** Dati per il modulo: la cartella da proporre, il gruppo, o il segnalibro da modificare. */
export interface Modulo {
  cartella?: string;
  gruppo?: string;
  iniziale?: Segnalibro;
}

/** Il modulo per un segnalibro nuovo o da modificare; `null` se si annulla. */
export function chiediSegnalibro({ cartella, gruppo, iniziale }: Modulo): Promise<Segnalibro | null> {
  const titolo = iniziale ? "Modifica segnalibro" : "Nuovo segnalibro";
  return finestrella<Segnalibro>(titolo, (finestra, fine) => {
    let tipo: Tipo = iniziale?.tipo ?? "comando";
    const tipi = document.createElement("div");
    tipi.className = "tipi";
    tipi.role = "radiogroup";
    const nome = campo("Nome", "Come lo cercherai");
    const valore = campo("Valore", "");
    const campoGruppo = campo("Gruppo", "Facoltativo: per esempio Lavoro");
    const suggeriti = document.createElement("datalist");
    suggeriti.id = "airix-gruppi";
    for (const nomeGruppo of gruppi()) suggeriti.append(new Option(nomeGruppo));
    campoGruppo.input.setAttribute("list", suggeriti.id);
    nome.input.value = iniziale?.nome ?? "";
    valore.input.value = iniziale?.valore ?? "";
    campoGruppo.input.value = iniziale?.gruppo ?? gruppo ?? "";
    const nota = document.createElement("p");
    nota.textContent = "Invio salva · Esc annulla · Tab passa al campo successivo";

    const pulsanti = TIPI.map((voce) => {
      const pulsante = document.createElement("button");
      pulsante.textContent = `${voce.segno} ${voce.nome}`;
      pulsante.role = "radio";
      pulsante.onmousedown = (evento) => evento.preventDefault();
      pulsante.onclick = () => scegli(voce.tipo);
      return pulsante;
    });
    const scegli = (scelto: Tipo) => {
      const prima = tipo;
      tipo = scelto;
      const voce = TIPI.find((voce) => voce.tipo === scelto)!;
      pulsanti.forEach((pulsante, indice) =>
        pulsante.setAttribute("aria-checked", String(TIPI[indice].tipo === scelto)),
      );
      valore.input.placeholder = voce.esempio;
      // La cartella del pannello è la proposta ovvia per una cartella.
      if (scelto === "cartella" && cartella && !valore.input.value)
        valore.input.value = cartella;
      else if (prima === "cartella" && scelto !== "cartella" && valore.input.value === cartella)
        valore.input.value = "";
    };
    tipi.append(...pulsanti);
    finestra.append(
      tipi,
      nome.etichetta,
      valore.etichetta,
      campoGruppo.etichetta,
      suggeriti,
      nota,
    );
    scegli(tipo);

    finestra.addEventListener("keydown", (evento) => {
      if (evento.key !== "Enter") return;
      evento.preventDefault();
      const dati = {
        nome: nome.input.value.trim(),
        valore: valore.input.value.trim(),
        gruppo: campoGruppo.input.value.trim() || undefined,
      };
      const occupato =
        dati.nome !== iniziale?.nome && tutti().some((voce) => voce.nome === dati.nome);
      if (!dati.nome || occupato) {
        nota.textContent = occupato
          ? "C'è già un segnalibro con questo nome: scegline un altro."
          : nota.textContent;
        nome.input.focus();
      } else if (!dati.valore) valore.input.focus();
      else fine({ ...dati, tipo });
    });
    nome.input.focus();
  });
}

function campo(titolo: string, suggerimento: string) {
  const etichetta = document.createElement("label");
  etichetta.textContent = titolo;
  const input = document.createElement("input");
  input.type = "text";
  input.spellcheck = false;
  input.placeholder = suggerimento;
  etichetta.append(input);
  return { etichetta, input };
}
