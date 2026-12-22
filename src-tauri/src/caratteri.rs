//! I nomi dei caratteri installati in Windows, per sceglierne uno nelle
//! preferenze. Quali sono a spaziatura fissa lo decide la pagina, misurandoli.

use std::collections::BTreeSet;

use winreg::{
    enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE},
    RegKey,
};

const CHIAVE: &str = r"Software\Microsoft\Windows NT\CurrentVersion\Fonts";

/// Le parole finali che indicano uno stile, non la famiglia.
const STILI: &[&str] = &[
    "Regular",
    "Normal",
    "Book",
    "Roman",
    "Bold",
    "Italic",
    "Oblique",
    "Light",
    "Thin",
    "Medium",
    "Black",
    "Heavy",
    "SemiBold",
    "Semibold",
    "DemiBold",
    "ExtraBold",
    "ExtraLight",
    "UltraLight",
    "UltraBold",
    "SemiLight",
    "Semilight",
    "Condensed",
    "SemiCondensed",
    "Extended",
    "Retina",
    "BoldItalic",
];

/// Le famiglie dei caratteri installati per tutti e per l'utente, senza stili,
/// in ordine alfabetico. Nel registro i nomi sono come "Consolas Bold
/// (TrueType)" o, per le raccolte, "Cambria & Cambria Math (TrueType)".
#[tauri::command]
pub fn caratteri_installati() -> Vec<String> {
    let mut famiglie = BTreeSet::new();
    for radice in [HKEY_LOCAL_MACHINE, HKEY_CURRENT_USER] {
        let Ok(chiave) = RegKey::predef(radice).open_subkey(CHIAVE) else {
            continue;
        };
        for (nome, _) in chiave.enum_values().flatten() {
            // I caratteri bitmap, come "Courier 10,12,15", non vanno nel terminale.
            if !nome.contains("(TrueType)") && !nome.contains("(OpenType)") {
                continue;
            }
            let nome = nome.split(" (").next().unwrap_or_default();
            for parte in nome.split(" & ") {
                let famiglia = senza_stili(parte.trim());
                if !famiglia.is_empty() {
                    famiglie.insert(famiglia);
                }
            }
        }
    }
    famiglie.into_iter().collect()
}

fn senza_stili(nome: &str) -> String {
    let mut parole: Vec<&str> = nome.split(' ').collect();
    while parole.len() > 1 && STILI.contains(parole.last().unwrap()) {
        parole.pop();
    }
    parole.join(" ")
}
