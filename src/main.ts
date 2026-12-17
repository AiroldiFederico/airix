import "@xterm/xterm/css/xterm.css";
import { ascoltaScorciatoie } from "./scorciatoie";
import { Sessioni } from "./sessioni";

ascoltaScorciatoie(new Sessioni(document.querySelector<HTMLElement>("#app")!));
