// Evita la finestra di console aggiuntiva nella versione finale.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod aggiornamenti;
mod appunti;
mod caratteri;
mod icona;
mod lingua;
mod link;
mod notifiche;
mod password;
mod profili;
mod segnalibri;
mod sudo;
mod tendina;
mod terminale;

use tauri::{Manager, RunEvent, WindowEvent};

fn main() {
    // Chi avvia Airix può avergli passato "ignora Ctrl+C", che le shell
    // erediterebbero: Ctrl+C non interromperebbe più i programmi.
    unsafe { windows_sys::Win32::System::Console::SetConsoleCtrlHandler(None, 0) };

    tauri::Builder::default()
        // Per primo: se Airix è già in ascolto nell'icona, riapre quello.
        .plugin(tauri_plugin_single_instance::init(|app, argomenti, _| {
            if !argomenti
                .iter()
                .any(|argomento| argomento == icona::NASCOSTO)
            {
                icona::mostra_finestra(app);
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_notification::init())
        .manage(terminale::Terminali::default())
        .manage(tendina::Tendina::default())
        .manage(icona::InAttesa::default())
        .setup(|app| {
            lingua::carica(app.handle());
            icona::crea(app.handle())?;
            if !std::env::args().any(|argomento| argomento == icona::NASCOSTO) {
                icona::crea_finestra(app.handle())?;
            }
            Ok(())
        })
        .on_window_event(|finestra, evento| {
            // Airix resta nell'icona, ma le shell della finestra si chiudono.
            if let WindowEvent::Destroyed = evento {
                finestra.state::<terminale::Terminali>().chiudi_tutti();
                finestra.state::<tendina::Tendina>().ferma();
            }
        })
        .invoke_handler(tauri::generate_handler![
            aggiornamenti::cerca_aggiornamento,
            aggiornamenti::installa_aggiornamento,
            appunti::copia,
            appunti::incolla,
            caratteri::caratteri_installati,
            icona::aggiorna_icona,
            icona::segnalibri_in_attesa,
            lingua::imposta_lingua,
            link::apri_link,
            notifiche::notifica,
            password::elenca_password,
            password::salva_password,
            password::elimina_password,
            password::inserisci_password,
            profili::elenca_profili,
            profili::elenca_contenitori,
            profili::nome_computer,
            segnalibri::esporta_segnalibri,
            sudo::stato_sudo,
            sudo::apri_impostazioni_sudo,
            terminale::apri_terminale,
            terminale::scrivi_terminale,
            terminale::ridimensiona_terminale,
            terminale::chiudi_terminale,
            tendina::imposta_tendina,
        ])
        .build(tauri::generate_context!())
        .expect("errore durante l'avvio di Airix")
        .run(|_, evento| {
            // Senza codice è solo la finestra che si è chiusa: si esce dall'icona.
            if let RunEvent::ExitRequested {
                code: None, api, ..
            } = evento
            {
                api.prevent_exit();
            }
        });
}
