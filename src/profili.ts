import { invoke } from "@tauri-apps/api/core";
import { t } from "./lingua";

/** Una shell che si può aprire. Corrisponde a `Profilo` in profili.rs. */
export type Profilo =
  | { tipo: "powershell" }
  | { tipo: "powershell7" }
  /** PowerShell, 7 o 5.1, da amministratore: Windows chiede conferma ogni volta. */
  | { tipo: "amministratore"; sette: boolean }
  | { tipo: "wsl"; distribuzione: string }
  | { tipo: "docker"; distribuzione: string; contenitore: string };

/** Un container attivo. Corrisponde a `Contenitore` in profili.rs. */
interface Contenitore {
  nome: string;
  immagine: string;
  /** Il progetto di docker compose, se il container ne fa parte. */
  progetto: string | null;
  stato: string;
}

export const elencaProfili = () => invoke<Profilo[]>("elenca_profili");

/** I container attivi, per ogni distribuzione WSL accesa che ne ha. */
const elencaContenitori = () =>
  invoke<[string, Contenitore[]][]>("elenca_contenitori").catch(() => []);

/** Il nome con cui la shell si mostra: nell'elenco, nelle schede, nel badge. */
export function nomeProfilo(profilo: Profilo): string {
  switch (profilo.tipo) {
    case "powershell":
      return "PowerShell";
    case "powershell7":
      return "PowerShell 7";
    case "amministratore":
      return t("{shell} (amministratore)", { shell: profilo.sette ? "PowerShell 7" : "PowerShell" });
    case "wsl":
      return profilo.distribuzione;
    case "docker":
      return profilo.contenitore;
  }
}

/** Il nome di questo computer, in minuscolo; vuoto se Windows non lo dice. */
export const computer: Promise<string> = invoke<string>("nome_computer")
  .then((nome) => nome.toLowerCase())
  .catch(() => "");

export const uguali = (primo: Profilo, secondo: Profilo) =>
  JSON.stringify(primo) === JSON.stringify(secondo);

/**
 * Le shell da proporre in un pannello nuovo. Con PowerShell 7 installata la 5.1
 * sarebbe quasi un doppione: resta nel menu del `+`, e dividendo un pannello che
 * la usa (`vicina`).
 */
export function daProporre(profili: Profilo[], vicina?: Profilo): Profilo[] {
  if (vicina?.tipo === "powershell" || !profili.some(({ tipo }) => tipo === "powershell7"))
    return profili;
  return profili.filter(({ tipo }) => tipo !== "powershell");
}

/**
 * `profilo` se si può ancora aprire: una distribuzione WSL può essere stata
 * tolta, un container fermato. Per i layout salvati.
 */
export async function disponibile(profilo: Profilo, profili: Profilo[]): Promise<boolean> {
  // Non sta tra le shell da scegliere: si apre solo dal menu del `+`.
  if (profilo.tipo === "amministratore") return true;
  if (profilo.tipo !== "docker") return profili.some((altro) => uguali(altro, profilo));
  const tutti = await elencaContenitori();
  return tutti.some(
    ([distribuzione, contenitori]) =>
      distribuzione === profilo.distribuzione &&
      contenitori.some(({ nome }) => nome === profilo.contenitore),
  );
}

/** I gruppi di container aperti nella scelta, finché Airix resta aperto. */
const gruppiAperti = new Set<string>();

/**
 * Mostra l'elenco dei profili e restituisce quello scelto. Sotto ogni
 * distribuzione WSL accesa compaiono, appena arrivano, i suoi container attivi,
 * raggruppati per progetto di docker compose. Con `fuoco` il primo prende la
 * tastiera.
 */
export function scegliProfilo(
  contenitore: HTMLElement,
  profili: Profilo[],
  fuoco = true,
): Promise<Profilo> {
  return new Promise((scelto) => {
    const menu = document.createElement("div");
    menu.className = "profili";
    const scegli = (profilo: Profilo) => {
      menu.remove();
      scelto(profilo);
    };

    const pulsanti = profili.map((profilo) => {
      const pulsante = document.createElement("button");
      pulsante.textContent = nomeProfilo(profilo);
      pulsante.onclick = () => scegli(profilo);
      return pulsante;
    });
    menu.append(...pulsanti);

    // Le frecce scorrono le voci visibili; a destra e a sinistra aprono e
    // chiudono i gruppi di container.
    menu.onkeydown = (evento) => {
      const attuale = document.activeElement as HTMLButtonElement;
      if (evento.key === "ArrowRight" || evento.key === "ArrowLeft") {
        const gruppo = attuale.matches(".gruppo-container")
          ? attuale
          : attuale.closest(".ramo")?.previousElementSibling;
        if (!(gruppo instanceof HTMLButtonElement) || !gruppo.matches(".gruppo-container")) return;
        evento.preventDefault();
        const aperto = gruppo.ariaExpanded === "true";
        if (aperto !== (evento.key === "ArrowRight")) gruppo.click();
        gruppo.focus();
        return;
      }
      const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
      if (!passo) return;
      evento.preventDefault();
      const visibili = [...menu.querySelectorAll("button")].filter(
        (pulsante) => pulsante.offsetParent !== null,
      );
      const indice = visibili.indexOf(attuale);
      visibili.at((indice + passo) % visibili.length)?.focus();
    };

    contenitore.append(menu);
    if (fuoco) pulsanti[0]?.focus();

    void elencaContenitori().then((tutti) => {
      if (!menu.isConnected) return;
      for (const [distribuzione, contenitori] of tutti) {
        const indice = profili.findIndex(
          (profilo) => profilo.tipo === "wsl" && profilo.distribuzione === distribuzione,
        );
        if (indice < 0) continue;
        const scelta = (nome: string) => () =>
          scegli({ tipo: "docker", distribuzione, contenitore: nome });
        // Una didascalia: sono container dentro la distribuzione, non altre shell.
        const didascalia = document.createElement("div");
        didascalia.className = "didascalia";
        didascalia.textContent = t("Container Docker in {distribuzione}", { distribuzione });
        pulsanti[indice].after(didascalia, ...rami(distribuzione, contenitori, scelta));
      }
    });
  });
}

/** I gruppi di container di una distribuzione, ciascuno con i suoi container. */
function rami(
  distribuzione: string,
  contenitori: Contenitore[],
  scelta: (nome: string) => () => void,
): HTMLElement[] {
  const progetti = Map.groupBy(contenitori, ({ progetto }) => progetto ?? "");
  // Pochi container in tutto: si vedono subito.
  const pochi = contenitori.length <= 4;
  // Prima i progetti di docker compose, in fondo i container sciolti.
  const ordinati = [...progetti].sort(([a], [b]) => Number(!a) - Number(!b) || a.localeCompare(b));
  const soloSciolti = ordinati.length === 1;
  return ordinati.flatMap(([progetto, membri]) => {
    const chiave = `${distribuzione}/${progetto}`;
    const gruppo = document.createElement("button");
    gruppo.className = "gruppo-container";
    const freccia = document.createElement("span");
    freccia.className = "freccia";
    const nome = document.createElement("span");
    nome.textContent = progetto || (soloSciolti ? t("Container") : t("Altri container"));
    const conta = document.createElement("small");
    conta.textContent = String(membri.length);
    gruppo.append(freccia, nome, conta);
    gruppo.title = progetto
      ? t('Container del progetto docker compose "{progetto}" in {distribuzione}', {
          progetto,
          distribuzione,
        })
      : t("Container in {distribuzione}", { distribuzione });

    const ramo = document.createElement("div");
    ramo.className = "ramo";
    ramo.append(
      ...membri.map(({ nome, immagine, stato }) => {
        const pulsante = document.createElement("button");
        pulsante.className = "contenitore";
        const titolo = document.createElement("span");
        titolo.textContent = nome;
        const dettaglio = document.createElement("small");
        dettaglio.textContent = immagine;
        pulsante.append(titolo, dettaglio);
        pulsante.title = `${immagine} · ${stato}`;
        pulsante.onclick = scelta(nome);
        return pulsante;
      }),
    );
    const mostra = (aperto: boolean) => {
      ramo.hidden = !aperto;
      gruppo.ariaExpanded = String(aperto);
      freccia.textContent = aperto ? "▾" : "▸";
    };
    gruppo.onclick = () => {
      const aperto = gruppo.ariaExpanded !== "true";
      if (aperto) gruppiAperti.add(chiave);
      else gruppiAperti.delete(chiave);
      mostra(aperto);
    };
    mostra(pochi || gruppiAperti.has(chiave));
    return [gruppo, ramo];
  });
}
