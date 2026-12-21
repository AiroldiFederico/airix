// Scrive latest.json, il file che Airix legge per sapere se c'è un aggiornamento.
// Va eseguito dopo `npm run tauri build` con la chiave di firma, e allegato alla
// release su GitHub insieme all'installer e alla sua firma (.sig).
//
//   node scripts/latest.mjs
import { readFileSync, writeFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
const installer = `Airix_${version}_x64-setup.exe`;
const cartella = "src-tauri/target/release/bundle/nsis";
const signature = readFileSync(`${cartella}/${installer}.sig`, "utf8");

// Le note sono la sezione della versione nel changelog, senza il titolo.
const changelog = readFileSync("CHANGELOG.md", "utf8");
const inizio = changelog.indexOf(`## [${version}]`);
if (inizio < 0) throw new Error(`Nel changelog manca la sezione ${version}`);
const fine = changelog.indexOf("\n## [", inizio + 1);
const notes = changelog
  .slice(inizio, fine < 0 ? undefined : fine)
  .split("\n")
  .slice(1)
  .join("\n")
  .trim();

const latest = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature,
      url: `https://github.com/AiroldiFederico/airix/releases/download/v${version}/${installer}`,
    },
  },
};
writeFileSync(`${cartella}/latest.json`, `${JSON.stringify(latest, null, 2)}\n`);
console.log(`${cartella}/latest.json per la versione ${version}`);
