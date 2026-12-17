import "@xterm/xterm/css/xterm.css";
import { elencaProfili, scegliProfilo } from "./profili";
import { usaTerminale } from "./terminale";

const app = document.querySelector<HTMLElement>("#app")!;

while (true) {
  const profili = await elencaProfili();
  // Senza WSL c'è solo PowerShell: inutile chiedere.
  const profilo =
    profili.length > 1 ? await scegliProfilo(app, profili) : profili[0];
  await usaTerminale(app, profilo);
}
