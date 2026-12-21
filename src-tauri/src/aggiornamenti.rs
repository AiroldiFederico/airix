//! Aggiornamenti: all'avvio Airix guarda su GitHub se c'è una release più
//! recente, firmata con la chiave di Airix, e la installa se lo si chiede.

use serde::Serialize;
use tauri::{AppHandle, Url};
use tauri_plugin_updater::{Updater, UpdaterExt};

#[derive(Serialize)]
pub struct Novita {
    versione: String,
    note: Option<String>,
}

fn aggiornatore(app: &AppHandle) -> Result<Updater, String> {
    let mut costruttore = app.updater_builder();
    // Per provare gli aggiornamenti senza pubblicare una release.
    if let Ok(indirizzo) = std::env::var("AIRIX_AGGIORNAMENTI") {
        let indirizzo = Url::parse(&indirizzo).map_err(|errore| errore.to_string())?;
        costruttore = costruttore
            .endpoints(vec![indirizzo])
            .map_err(|errore| errore.to_string())?;
    }
    costruttore.build().map_err(|errore| errore.to_string())
}

/// La versione più recente disponibile, se è più nuova di questa.
#[tauri::command]
pub async fn cerca_aggiornamento(app: AppHandle) -> Result<Option<Novita>, String> {
    let aggiornamento = aggiornatore(&app)?
        .check()
        .await
        .map_err(|errore| errore.to_string())?;
    Ok(aggiornamento.map(|aggiornamento| Novita {
        versione: aggiornamento.version,
        note: aggiornamento.body,
    }))
}

/// Scarica e installa la versione nuova; l'installer chiude e riavvia Airix.
#[tauri::command]
pub async fn installa_aggiornamento(app: AppHandle) -> Result<(), String> {
    let Some(aggiornamento) = aggiornatore(&app)?
        .check()
        .await
        .map_err(|errore| errore.to_string())?
    else {
        return Ok(());
    };
    aggiornamento
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|errore| errore.to_string())
}
