//! L'icona di Airix accanto all'orologio. Con il clic destro mostra i segnalibri,
//! anche con la finestra chiusa: chiudendola, Airix resta in ascolto qui finché
//! si sceglie Esci.

use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::thread;

use serde::{Deserialize, Serialize};
use tauri::menu::{CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindowBuilder, Wry};
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

use crate::lingua::{self, testo};

/// Avviato con Windows, Airix mostra solo l'icona.
pub const NASCOSTO: &str = "--nascosto";

const ID: &str = "airix";
/// Prima del nome del segnalibro, nell'id della sua voce.
const SEGNALIBRO: &str = "segnalibro:";
const AVVIO: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";

/// Un segnalibro o, se ha delle voci, un gruppo.
#[derive(Serialize, Deserialize)]
pub struct Voce {
    nome: String,
    voci: Option<Vec<Voce>>,
}

/// I segnalibri scelti dall'icona che la finestra deve ancora aprire.
#[derive(Default)]
pub struct InAttesa(Mutex<Vec<String>>);

/// Mette l'icona accanto all'orologio, con i segnalibri dell'ultima volta.
pub fn crea(app: &AppHandle) -> tauri::Result<()> {
    let mut icona = TrayIconBuilder::with_id(ID)
        .tooltip(nome_app(app))
        .menu(&menu(app, &leggi(app))?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, evento| match evento.id().as_ref() {
            "apri" => mostra_finestra(app),
            "avvio" => {
                if let Err(errore) = alterna_avvio(app) {
                    eprintln!("avvio con Windows: {errore}");
                }
            }
            "esci" => app.exit(0),
            id => {
                if let Some(nome) = id.strip_prefix(SEGNALIBRO) {
                    let attesa = app.state::<InAttesa>();
                    attesa.0.lock().unwrap().push(nome.to_owned());
                    mostra_finestra(app);
                }
            }
        })
        .on_tray_icon_event(|icona, evento| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = evento
            {
                mostra_finestra(icona.app_handle());
            }
        });
    if let Some(immagine) = app.default_window_icon() {
        icona = icona.icon(immagine.clone());
    }
    icona.build(app)?;
    Ok(())
}

/// Porta la finestra in primo piano, o la riapre se era stata chiusa.
pub fn mostra_finestra(app: &AppHandle) {
    let app = app.clone();
    // Su Windows creare una finestra mentre si gestisce un evento blocca l'app.
    thread::spawn(move || {
        let esito = (|| {
            let Some(finestra) = app.get_webview_window("main") else {
                return crea_finestra(&app);
            };
            finestra.unminimize()?;
            finestra.show()?;
            finestra.set_focus()?;
            // Se si sta ancora caricando, li chiede da sé appena pronta.
            finestra.emit("airix:icona", ())
        })();
        if let Err(errore) = esito {
            eprintln!("finestra: {errore}");
        }
    });
}

pub fn crea_finestra(app: &AppHandle) -> tauri::Result<()> {
    let configurazione = &app.config().app.windows[0];
    // La pagina deve sapere la lingua prima di disegnare qualcosa.
    let lingua = format!("window.AIRIX_LINGUA = {:?};", lingua::corrente());
    WebviewWindowBuilder::from_config(app, configurazione)?
        .initialization_script(lingua)
        .build()?;
    Ok(())
}

/// I nomi dei segnalibri scelti dall'icona, una volta sola.
#[tauri::command]
pub fn segnalibri_in_attesa(attesa: State<InAttesa>) -> Vec<String> {
    std::mem::take(&mut attesa.0.lock().unwrap())
}

/// Aggiorna i segnalibri nel menu, e li ricorda per il prossimo avvio.
#[tauri::command(async)]
pub fn aggiorna_icona(app: AppHandle, voci: Vec<Voce>) -> Result<(), String> {
    let percorso = file_segnalibri(&app)?;
    if let Some(cartella) = percorso.parent() {
        fs::create_dir_all(cartella).map_err(|errore| errore.to_string())?;
    }
    let testo = serde_json::to_string(&voci).map_err(|errore| errore.to_string())?;
    fs::write(percorso, testo).map_err(|errore| errore.to_string())?;
    mostra_voci(&app, &voci).map_err(|errore| errore.to_string())
}

/// Riscrive il menu, per esempio in un'altra lingua, con gli stessi segnalibri.
pub fn ridisegna(app: &AppHandle) -> tauri::Result<()> {
    mostra_voci(app, &leggi(app))
}

fn mostra_voci(app: &AppHandle, voci: &[Voce]) -> tauri::Result<()> {
    match app.tray_by_id(ID) {
        Some(icona) => icona.set_menu(Some(menu(app, voci)?)),
        None => Ok(()),
    }
}

fn file_segnalibri(app: &AppHandle) -> Result<PathBuf, String> {
    let cartella = app.path().app_local_data_dir();
    cartella
        .map(|cartella| cartella.join("segnalibri-icona.json"))
        .map_err(|errore| errore.to_string())
}

fn leggi(app: &AppHandle) -> Vec<Voce> {
    file_segnalibri(app)
        .ok()
        .and_then(|percorso| fs::read_to_string(percorso).ok())
        .and_then(|testo| serde_json::from_str(&testo).ok())
        .unwrap_or_default()
}

fn menu(app: &AppHandle, voci: &[Voce]) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::new(app)?;
    for voce in segnalibri(app, voci)? {
        menu.append(voce.as_ref())?;
    }
    if voci.is_empty() {
        menu.append(&MenuItem::new(
            app,
            testo([
                "Nessun segnalibro",
                "No bookmarks",
                "Aucun favori",
                "No hay marcadores",
            ]),
            false,
            None::<&str>,
        )?)?;
    }
    menu.append(&PredefinedMenuItem::separator(app)?)?;
    let apri = format!(
        "{} {}",
        testo(["Apri", "Open", "Ouvrir", "Abrir"]),
        nome_app(app)
    );
    menu.append(&MenuItem::with_id(app, "apri", apri, true, None::<&str>)?)?;
    menu.append(&CheckMenuItem::with_id(
        app,
        "avvio",
        testo([
            "Avvia con Windows",
            "Start with Windows",
            "Démarrer avec Windows",
            "Iniciar con Windows",
        ]),
        true,
        avvio_attivo(app),
        None::<&str>,
    )?)?;
    menu.append(&MenuItem::with_id(
        app,
        "esci",
        testo(["Esci", "Quit", "Quitter", "Salir"]),
        true,
        None::<&str>,
    )?)?;
    Ok(menu)
}

fn segnalibri(app: &AppHandle, voci: &[Voce]) -> tauri::Result<Vec<Box<dyn IsMenuItem<Wry>>>> {
    voci.iter()
        .map(|voce| {
            // Nei menu di Windows una & sola sottolinea la lettera dopo.
            let nome = voce.nome.replace('&', "&&");
            let voce: Box<dyn IsMenuItem<Wry>> = match &voce.voci {
                Some(interne) => {
                    let gruppo = Submenu::new(app, nome, !interne.is_empty())?;
                    for interna in segnalibri(app, interne)? {
                        gruppo.append(interna.as_ref())?;
                    }
                    Box::new(gruppo)
                }
                None => {
                    let id = format!("{SEGNALIBRO}{}", voce.nome);
                    Box::new(MenuItem::with_id(app, id, nome, true, None::<&str>)?)
                }
            };
            Ok(voce)
        })
        .collect()
}

/// "Airix", o "Airix sviluppo" per la versione di sviluppo.
fn nome_app(app: &AppHandle) -> &str {
    app.config().product_name.as_deref().unwrap_or("Airix")
}

fn avvio_attivo(app: &AppHandle) -> bool {
    RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(AVVIO)
        .and_then(|chiave| chiave.get_value::<String, _>(nome_app(app)))
        .is_ok()
}

/// La voce del menu ha già cambiato il suo segno: qui si allinea il registro.
fn alterna_avvio(app: &AppHandle) -> std::io::Result<()> {
    let (chiave, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(AVVIO)?;
    if avvio_attivo(app) {
        return chiave.delete_value(nome_app(app));
    }
    let comando = format!("\"{}\" {NASCOSTO}", std::env::current_exe()?.display());
    chiave.set_value(nome_app(app), &comando)
}
