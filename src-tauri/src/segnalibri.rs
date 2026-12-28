//! I segnalibri stanno nel WebView: qui si salvano in un file scelto da chi usa
//! Airix, per portarli su un altro computer o darli a qualcuno.

use std::fs;

use rfd::FileDialog;
use tauri::WebviewWindow;

/// Chiede dove salvare `testo` e lo scrive; il percorso, o nulla se si annulla.
// In un altro thread: la finestra di Windows non deve fermare i terminali.
#[tauri::command(async)]
pub fn esporta_segnalibri(
    finestra: WebviewWindow,
    testo: String,
) -> Result<Option<String>, String> {
    let Some(percorso) = FileDialog::new()
        .set_parent(&finestra)
        .set_title("Esporta segnalibri")
        .set_file_name("segnalibri-airix.json")
        .add_filter("Segnalibri di Airix", &["json"])
        .save_file()
    else {
        return Ok(None);
    };
    fs::write(&percorso, testo).map_err(|errore| errore.to_string())?;
    Ok(Some(percorso.display().to_string()))
}
