//! I link cliccati nei terminali, aperti nel browser predefinito.

use std::ptr::{null, null_mut};

use windows_sys::Win32::UI::Shell::ShellExecuteW;
use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

use crate::lingua::testo;

/// Apre `url` nel browser. Solo pagine web: il testo di un terminale può venire
/// da chiunque, e Windows con altri indirizzi avvierebbe programmi.
#[tauri::command]
pub fn apri_link(url: String) -> Result<(), String> {
    if !pagina_web(&url) {
        return Err(testo([
            "non è l'indirizzo di una pagina web",
            "it is not a web page address",
            "ce n'est pas l'adresse d'une page web",
            "no es la dirección de una página web",
        ])
        .into());
    }
    let url: Vec<u16> = url.encode_utf16().chain([0]).collect();
    let esito = unsafe {
        ShellExecuteW(
            null_mut(),
            null(),
            url.as_ptr(),
            null(),
            null(),
            SW_SHOWNORMAL,
        )
    } as usize;
    // Fino a 32 è un codice d'errore.
    if esito > 32 {
        Ok(())
    } else {
        Err(testo([
            "Windows non è riuscito ad aprire il browser",
            "Windows could not open the browser",
            "Windows n'a pas pu ouvrir le navigateur",
            "Windows no ha podido abrir el navegador",
        ])
        .into())
    }
}

fn pagina_web(url: &str) -> bool {
    let minuscolo = url.to_ascii_lowercase();
    (minuscolo.starts_with("http://") || minuscolo.starts_with("https://"))
        && !url.chars().any(char::is_control)
}

#[cfg(test)]
mod tests {
    use super::pagina_web;

    #[test]
    fn solo_pagine_web() {
        assert!(pagina_web("https://example.com/a?b=c#d"));
        assert!(pagina_web("HTTP://example.com"));
        assert!(!pagina_web("file:///C:/Windows/System32/calc.exe"));
        assert!(!pagina_web("C:\\Windows\\System32\\calc.exe"));
        assert!(!pagina_web("ms-settings:"));
        assert!(!pagina_web("https://example.com/\0calc"));
    }
}
