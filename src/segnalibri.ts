import { finestrella } from "./finestrella";
import { t, type Testo } from "./lingua";

export type Tipo = "cartella" | "comando" | "connessione";

/** Una cosa usata spesso, salvata con un nome: dove andare o cosa eseguire. */
export interface Segnalibro {
  nome: string;
  tipo: Tipo;
  /** La cartella, il comando o il comando di connessione (`ssh …`). */
  valore: string;
  /**
   * Il gruppo in cui sta nella barra laterale, come percorso: "Lavoro" o, per
   * un sottogruppo, "Lavoro/Clienti". Senza, sta in cima.
   */
  gruppo?: string;
}

/** Tra un gruppo e i suoi sottogruppi nel percorso; non può stare in un nome. */
export const SEPARATORE = "/";

/** Il nome di un gruppo, senza i gruppi che lo contengono. */
export const nomeGruppo = (percorso: string): string => percorso.split(SEPARATORE).at(-1)!;

/** Il gruppo che contiene `percorso`; nessuno per quelli al primo livello. */
export function padreDi(percorso: string): string | undefined {
  const fine = percorso.lastIndexOf(SEPARATORE);
  return fine < 0 ? undefined : percorso.slice(0, fine);
}

/** Vero se `percorso` è `gruppo` o sta dentro di lui, a qualunque livello. */
export const dentro = (percorso: string, gruppo: string): boolean =>
  percorso === gruppo || percorso.startsWith(gruppo + SEPARATORE);

/** "Lavoro / Clienti/" diventa "Lavoro/Clienti"; vuoto se non resta nulla. */
export const pulisciPercorso = (percorso: string): string =>
  percorso
    .split(SEPARATORE)
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(SEPARATORE);

/** Un nome di gruppo, senza il separatore dei percorsi. */
export const pulisciNome = (nome: string): string => nome.replaceAll(SEPARATORE, "-").trim();

/** `percorso` con `gruppo` (o lui stesso) sostituito da `nuovo`, se ci sta dentro. */
function sposta(percorso: string, gruppo: string, nuovo: string | undefined): string | undefined {
  if (!dentro(percorso, gruppo)) return percorso;
  const resto = percorso.slice(gruppo.length + 1);
  return [nuovo, resto].filter(Boolean).join(SEPARATORE) || undefined;
}

const TIPI: { tipo: Tipo; nome: Testo; segno: string; esempio: string }[] = [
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

/**
 * I percorsi dei gruppi, anche vuoti, nell'ordine in cui stanno nella barra:
 * ci sono sempre anche i gruppi che contengono gli altri.
 */
export function gruppi(): string[] {
  const elenco: string[] = [];
  const aggiungi = (percorso: string) => {
    const padre = padreDi(percorso);
    if (padre) aggiungi(padre);
    if (!elenco.includes(percorso)) elenco.push(percorso);
  };
  for (const percorso of leggi<string>(CHIAVE_GRUPPI)) aggiungi(percorso);
  for (const { gruppo } of tutti()) if (gruppo) aggiungi(gruppo);
  return elenco;
}

/** I gruppi direttamente dentro `padre`, o al primo livello. */
export const sottogruppi = (padre?: string): string[] =>
  gruppi().filter((percorso) => padreDi(percorso) === padre);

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

/**
 * Aggiunge `nuovi` e i loro gruppi senza toccare ciò che c'è: uno uguale non si
 * ripete, anche se è stato spostato, e uno diverso con un nome già usato prende
 * un numero.
 */
export function aggiungiTutti(
  nuovi: Segnalibro[],
  nuoviGruppi: string[],
): { aggiunti: number; presenti: number } {
  const elenco = tutti();
  const prima = elenco.length;
  for (const nuovo of nuovi) {
    let nome = nuovo.nome;
    let omonimo: Segnalibro | undefined;
    for (let numero = 2; (omonimo = elenco.find((voce) => voce.nome === nome)); numero++) {
      if (omonimo.tipo === nuovo.tipo && omonimo.valore === nuovo.valore) break;
      nome = `${nuovo.nome} (${numero})`;
    }
    if (!omonimo) elenco.push({ ...nuovo, nome });
  }
  const aggiunti = elenco.length - prima;
  salva(elenco, [...new Set([...gruppi(), ...nuoviGruppi])]);
  return { aggiunti, presenti: nuovi.length - aggiunti };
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

/** I segnalibri nello stesso gruppo di `segnalibro`, lui compreso, in ordine. */
export const compagni = ({ gruppo }: Segnalibro): Segnalibro[] =>
  tutti().filter((voce) => (voce.gruppo ?? "") === (gruppo ?? ""));

/** Scambia il segnalibro con quello prima (-1) o dopo (1) di lui nel suo gruppo. */
export function ordinaSegnalibro(nome: string, passo: -1 | 1): void {
  const elenco = tutti();
  const segnalibro = elenco.find((voce) => voce.nome === nome);
  if (!segnalibro) return;
  const vicini = compagni(segnalibro).map((voce) => voce.nome);
  const altro = vicini[vicini.indexOf(nome) + passo];
  if (altro === undefined) return;
  const [qui, li] = [nome, altro].map((cerca) => elenco.findIndex((voce) => voce.nome === cerca));
  [elenco[qui], elenco[li]] = [elenco[li], elenco[qui]];
  salva(elenco);
}

/**
 * Scambia il gruppo con quello prima (-1) o dopo (1) di lui allo stesso livello;
 * ognuno porta con sé i suoi sottogruppi.
 */
export function ordinaGruppo(percorso: string, passo: -1 | 1): void {
  const fratelli = sottogruppi(padreDi(percorso));
  const qui = fratelli.indexOf(percorso);
  const li = qui + passo;
  if (qui < 0 || !fratelli[li]) return;
  [fratelli[qui], fratelli[li]] = [fratelli[li], fratelli[qui]];
  const elenco = gruppi();
  const ordinati = fratelli.flatMap((fratello) => elenco.filter((voce) => dentro(voce, fratello)));
  salva(tutti(), [...elenco.filter((voce) => !ordinati.includes(voce)), ...ordinati]);
}

/** Aggiunge il gruppo `percorso`, con i gruppi che lo contengono. */
export function aggiungiGruppo(percorso: string): void {
  percorso = pulisciPercorso(percorso);
  if (percorso && !gruppi().includes(percorso)) salva(tutti(), [...gruppi(), percorso]);
}

/**
 * Porta il gruppo `gruppo`, con tutto ciò che contiene, al percorso `nuovo`;
 * con `nuovo` vuoto il contenuto sale al primo livello.
 */
function riporta(gruppo: string, nuovo: string | undefined): void {
  const elencoGruppi = gruppi()
    .map((percorso) => sposta(percorso, gruppo, nuovo))
    .filter((percorso): percorso is string => percorso !== undefined)
    .filter((percorso, indice, elenco) => elenco.indexOf(percorso) === indice);
  salva(
    tutti().map((segnalibro) =>
      segnalibro.gruppo ? { ...segnalibro, gruppo: sposta(segnalibro.gruppo, gruppo, nuovo) } : segnalibro,
    ),
    elencoGruppi,
  );
}

/** Dà al gruppo un nome nuovo, nello stesso posto; il percorso nuovo, o nulla. */
export function rinominaGruppo(percorso: string, nome: string): string | undefined {
  nome = pulisciNome(nome);
  const padre = padreDi(percorso);
  const nuovo = padre ? `${padre}${SEPARATORE}${nome}` : nome;
  if (!nome || nuovo === percorso) return undefined;
  riporta(percorso, nuovo);
  return nuovo;
}

/**
 * Mette il gruppo, con tutto ciò che contiene, dentro `padre`, o al primo
 * livello. Un gruppo non può finire dentro sé stesso. Il percorso nuovo, o nulla.
 */
export function spostaGruppo(percorso: string, padre?: string): string | undefined {
  if (padre && dentro(padre, percorso)) return undefined;
  const nome = nomeGruppo(percorso);
  const nuovo = padre ? `${padre}${SEPARATORE}${nome}` : nome;
  if (nuovo === percorso) return undefined;
  riporta(percorso, nuovo);
  return nuovo;
}

/** Toglie il gruppo; segnalibri e sottogruppi salgono nel gruppo che lo conteneva. */
export function eliminaGruppo(percorso: string): void {
  riporta(percorso, padreDi(percorso));
}

/** Nel valore di un segnalibro, il punto da completare a mano prima di eseguirlo. */
const SEGNAPOSTO = "{?}";

/** Il comando del segnalibro, con il segnaposto se c'è. */
export const comandoDi = ({ tipo, valore }: Segnalibro): string =>
  // Le virgolette doppie vanno bene sia in PowerShell sia in bash.
  tipo === "cartella" ? `cd "${valore}"` : valore;

/**
 * I tasti che scrivono `comando` nella shell, con l'Invio se `esegui`. Con un
 * segnaposto l'Invio non c'è mai: il cursore torna lì, pronto per completare.
 */
export function tastiPer(comando: string, esegui: boolean): string {
  const [prima, ...resto] = comando.split(SEGNAPOSTO);
  if (!resto.length) return esegui ? `${comando}\r` : comando;
  const dopo = resto.join("");
  return prima + dopo + "\x1b[D".repeat([...dopo].length);
}

/** Ciò che va scritto nella shell per usare il segnalibro. */
export const testoDa = (segnalibro: Segnalibro, esegui: boolean): string =>
  tastiPer(comandoDi(segnalibro), esegui);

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
  return finestrella<Scelta | "nuovo">(t("Segnalibri"), (finestra, fine) => {
    const filtro = document.createElement("input");
    filtro.type = "text";
    filtro.placeholder = t("Cerca…");
    filtro.spellcheck = false;
    filtro.setAttribute("aria-label", t("Cerca nei segnalibri"));
    const lista = document.createElement("div");
    lista.className = "elenco";
    const nuovo = document.createElement("button");
    nuovo.className = "nuovo";
    nuovo.textContent = t("+ Nuovo segnalibro");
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
        ? t("Invio usa · Maiusc+Invio scrive senza eseguire · Canc elimina · Ctrl+N nuovo")
        : t("Nessun segnalibro: Ctrl+N o il pulsante qui sopra per aggiungerne uno.");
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
  const titolo = iniziale ? t("Modifica segnalibro") : t("Nuovo segnalibro");
  return finestrella<Segnalibro>(titolo, (finestra, fine) => {
    let tipo: Tipo = iniziale?.tipo ?? "comando";
    const tipi = document.createElement("div");
    tipi.className = "tipi";
    tipi.role = "radiogroup";
    const nome = campo(t("Nome"), t("Come lo cercherai"));
    const valore = campo(t("Valore"), "");
    const campoGruppo = campo(t("Gruppo"), t("Facoltativo: per esempio Lavoro o Lavoro/Clienti"));
    const suggeriti = document.createElement("datalist");
    suggeriti.id = "airix-gruppi";
    for (const nomeGruppo of gruppi()) suggeriti.append(new Option(nomeGruppo));
    campoGruppo.input.setAttribute("list", suggeriti.id);
    nome.input.value = iniziale?.nome ?? "";
    valore.input.value = iniziale?.valore ?? "";
    campoGruppo.input.value = iniziale?.gruppo ?? gruppo ?? "";
    const nota = document.createElement("p");
    nota.textContent = t("Invio salva · Esc annulla · Tab passa al campo successivo");
    const aiuto = document.createElement("p");
    aiuto.textContent = t(
      "Con {segnaposto} nel valore il comando non parte da solo: il cursore si ferma lì e lo completi tu.",
      { segnaposto: SEGNAPOSTO },
    );

    const pulsanti = TIPI.map((voce) => {
      const pulsante = document.createElement("button");
      pulsante.textContent = `${voce.segno} ${t(voce.nome)}`;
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
      valore.input.placeholder =
        scelto === "connessione" ? t("ssh utente@server") : voce.esempio;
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
      aiuto,
      nota,
    );
    scegli(tipo);

    finestra.addEventListener("keydown", (evento) => {
      if (evento.key !== "Enter") return;
      evento.preventDefault();
      const dati = {
        nome: nome.input.value.trim(),
        valore: valore.input.value.trim(),
        gruppo: pulisciPercorso(campoGruppo.input.value) || undefined,
      };
      const occupato =
        dati.nome !== iniziale?.nome && tutti().some((voce) => voce.nome === dati.nome);
      if (!dati.nome || occupato) {
        nota.textContent = occupato
          ? t("C'è già un segnalibro con questo nome: scegline un altro.")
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
