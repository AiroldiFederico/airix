//! La lingua di Airix. La sceglie l'installer, che la salva nel registro; le
//! preferenze cambiano lo stesso valore, così la ritrovano anche il menu
//! dell'icona, gli aggiornamenti e la disinstallazione.

use std::sync::atomic::{AtomicU8, Ordering};

use tauri::AppHandle;
use windows_sys::Win32::Globalization::GetUserDefaultUILanguage;
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

/// Il nome lo decide il modello dell'installer di Tauri.
const VALORE: &str = "Installer Language";

/// Come `publisher` in tauri.conf.json, che a programma avviato non si può leggere:
/// Tauri lo lascia vuoto.
const EDITORE: &str = env!("CARGO_PKG_AUTHORS");

/// Il codice usato da lingua.ts e quello di Windows, che scrive l'installer.
const LINGUE: [(&str, u16); 4] = [("it", 1040), ("en", 1033), ("fr", 1036), ("es", 1034)];
const INGLESE: u8 = 1;

/// L'indice in `LINGUE` di quella in uso.
static CORRENTE: AtomicU8 = AtomicU8::new(0);

/// All'avvio: la lingua scelta o, senza, quella di Windows.
pub fn carica(app: &AppHandle) {
    let scelta = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(chiave(app))
        .and_then(|chiave| chiave.get_value::<String, _>(VALORE))
        .ok()
        .and_then(|codice| codice.parse().ok())
        .unwrap_or_else(|| unsafe { GetUserDefaultUILanguage() });
    CORRENTE.store(indice(scelta), Ordering::Relaxed);
}

/// Conta solo la lingua, nei 10 bit bassi, non il paese: il francese del Canada
/// è francese. Per le lingue che Airix non parla, l'inglese.
fn indice(codice: u16) -> u8 {
    LINGUE
        .iter()
        .position(|(_, altro)| altro & 0x3ff == codice & 0x3ff)
        .map_or(INGLESE, |indice| indice as u8)
}

/// Dove l'installer salva la lingua: `Software\<editore>\<prodotto>`.
fn chiave(app: &AppHandle) -> String {
    let prodotto = app.config().product_name.as_deref().unwrap_or("Airix");
    format!(r"Software\{EDITORE}\{prodotto}")
}

/// Il codice della lingua in uso, per lingua.ts.
pub fn corrente() -> &'static str {
    LINGUE[CORRENTE.load(Ordering::Relaxed) as usize].0
}

/// Il testo nella lingua in uso, tra italiano, inglese, francese e spagnolo.
pub fn testo(testi: [&'static str; 4]) -> &'static str {
    testi[CORRENTE.load(Ordering::Relaxed) as usize]
}

/// Cambia la lingua e la ricorda; il menu dell'icona si aggiorna subito.
#[tauri::command(async)]
pub fn imposta_lingua(app: AppHandle, lingua: String) -> Result<(), String> {
    let indice = LINGUE
        .iter()
        .position(|(nome, _)| *nome == lingua)
        .ok_or_else(|| format!("lingua sconosciuta: {lingua}"))?;
    RegKey::predef(HKEY_CURRENT_USER)
        .create_subkey(chiave(&app))
        .and_then(|(chiave, _)| chiave.set_value(VALORE, &LINGUE[indice].1.to_string()))
        .map_err(|errore| errore.to_string())?;
    CORRENTE.store(indice as u8, Ordering::Relaxed);
    crate::icona::ridisegna(&app).map_err(|errore| errore.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stesso_editore_dell_installer() {
        let configurazione: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert_eq!(configurazione["bundle"]["publisher"], EDITORE);
    }

    #[test]
    fn lingua_dal_codice_di_windows() {
        let nome = |codice| LINGUE[indice(codice) as usize].0;
        assert_eq!(nome(1040), "it");
        assert_eq!(nome(2064), "it"); // Svizzera
        assert_eq!(nome(2057), "en"); // Regno Unito
        assert_eq!(nome(3084), "fr"); // Canada
        assert_eq!(nome(3082), "es"); // Spagna
        assert_eq!(nome(1031), "en"); // tedesco
    }
}
