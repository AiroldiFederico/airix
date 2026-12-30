import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { Disposizione } from "./layout";
import { preferenze } from "./preferenze";
import { elencaProfili, type Profilo } from "./profili";
import {
  comandoDi,
  nomeGruppo,
  osservaSegnalibri,
  sottogruppi,
  tutti,
  type Segnalibro,
} from "./segnalibri";

/** Corrisponde a `Voce` in icona.rs: con `voci` è un gruppo. */
interface Voce {
  nome: string;
  voci?: Voce[];
}

/** Una sessione da aprire, con il suo nome. */
export interface DaAprire {
  nome: string;
  disposizione: Disposizione;
}

/** Prima i segnalibri del gruppo e poi i sottogruppi, come cartelle. */
const voci = (gruppo?: string): Voce[] => [
  ...tutti()
    .filter((segnalibro) => (segnalibro.gruppo || undefined) === gruppo)
    .map(({ nome }) => ({ nome })),
  ...sottogruppi(gruppo).map((percorso) => ({
    nome: nomeGruppo(percorso),
    voci: voci(percorso),
  })),
];

/** Tiene aggiornati i segnalibri nel menu dell'icona accanto all'orologio. */
export function aggiornaIcona(): void {
  const manda = () => void invoke("aggiorna_icona", { voci: voci() }).catch(console.error);
  osservaSegnalibri(manda);
  manda();
}

/** Le sessioni per i segnalibri scelti dall'icona e non ancora aperti. */
export async function daIcona(): Promise<DaAprire[]> {
  const nomi = await invoke<string[]>("segnalibri_in_attesa").catch(() => []);
  const segnalibri = nomi.flatMap((nome) => tutti().find((voce) => voce.nome === nome) ?? []);
  return Promise.all(segnalibri.map(sessioneDi));
}

/** Chiama `apri` per ogni segnalibro scelto dall'icona da qui in poi. */
export async function ascoltaIcona(apri: (sessione: DaAprire) => void): Promise<void> {
  const prendi = async () => (await daIcona()).forEach(apri);
  await listen("airix:icona", () => void prendi().catch(console.error));
  // Quelli scelti mentre la finestra si caricava.
  await prendi();
}

/**
 * La shell scelta nelle preferenze, tranne per le cartelle dell'altro sistema:
 * quelle di Windows si aprono in PowerShell, quelle di Linux in WSL.
 */
async function shellPer({ tipo, valore }: Segnalibro): Promise<Profilo> {
  const { shellIcona } = preferenze();
  if (tipo !== "cartella") return shellIcona;
  if (/^([a-z]:|\\\\)/i.test(valore))
    return shellIcona.tipo === "wsl" ? { tipo: "powershell" } : shellIcona;
  if (!valore.startsWith("/") || shellIcona.tipo === "wsl") return shellIcona;
  return (await elencaProfili()).find((profilo) => profilo.tipo === "wsl") ?? shellIcona;
}

async function sessioneDi(segnalibro: Segnalibro): Promise<DaAprire> {
  return {
    nome: segnalibro.nome,
    disposizione: { profilo: await shellPer(segnalibro), comando: comandoDi(segnalibro) },
  };
}
