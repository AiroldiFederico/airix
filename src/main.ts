import { getVersion } from "@tauri-apps/api/app";

const app = document.querySelector<HTMLElement>("#app")!;

app.textContent = `Airix ${await getVersion()}`;
