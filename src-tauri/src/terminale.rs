//! Crea, ridimensiona e chiude i terminali. Trasporta byte senza interpretarli.

use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc::{self, Sender};
use std::sync::Mutex;
use std::thread;

use portable_pty::{native_pty_system, MasterPty, PtySize};
use tauri::ipc::{Channel, InvokeResponseBody};
use tauri::{AppHandle, Manager, State};

use crate::profili::Profilo;

struct Terminale {
    master: Box<dyn MasterPty + Send>,
    input: Sender<Vec<u8>>,
}

#[derive(Default)]
pub struct Terminali {
    prossimo_id: AtomicU32,
    aperti: Mutex<HashMap<u32, Terminale>>,
}

impl Terminali {
    /// Manda `dati` alla shell; se il terminale si è già chiuso non fa nulla.
    pub fn scrivi(&self, id: u32, dati: Vec<u8>) {
        if let Some(terminale) = self.aperti.lock().unwrap().get(&id) {
            let _ = terminale.input.send(dati);
        }
    }

    /// Fa terminare tutte le shell, quando si chiude la finestra.
    pub fn chiudi_tutti(&self) {
        for (_, chiuso) in self.aperti.lock().unwrap().drain() {
            thread::spawn(move || drop(chiuso));
        }
    }
}

fn dimensione(colonne: u16, righe: u16) -> PtySize {
    PtySize {
        rows: righe,
        cols: colonne,
        pixel_width: 0,
        pixel_height: 0,
    }
}

/// Avvia la shell del profilo, in `cartella` se c'è, e restituisce l'id del
/// terminale. I byte prodotti arrivano su `output`; per ultimo arriva, come
/// numero, il codice di uscita.
#[tauri::command]
pub fn apri_terminale(
    app: AppHandle,
    terminali: State<Terminali>,
    profilo: Profilo,
    cartella: Option<String>,
    colonne: u16,
    righe: u16,
    output: Channel<InvokeResponseBody>,
) -> Result<u32, String> {
    let pty = native_pty_system()
        .openpty(dimensione(colonne, righe))
        .map_err(|e| e.to_string())?;
    let mut lettore = pty.master.try_clone_reader().map_err(|e| e.to_string())?;
    let mut scrittore = pty.master.take_writer().map_err(|e| e.to_string())?;

    let casa = app.path().home_dir().ok();
    let comando = profilo.comando(casa.as_deref(), cartella.as_deref());
    let mut shell = pty
        .slave
        .spawn_command(comando)
        .map_err(|e| e.to_string())?;

    // La scrittura può bloccarsi se la shell non legge: sta in un thread suo,
    // così non ferma mai la finestra.
    let (input, da_scrivere) = mpsc::channel::<Vec<u8>>();
    thread::spawn(move || {
        for dati in da_scrivere {
            if scrittore.write_all(&dati).is_err() {
                break;
            }
        }
    });

    let id = terminali.prossimo_id.fetch_add(1, Ordering::Relaxed);
    terminali.aperti.lock().unwrap().insert(
        id,
        Terminale {
            master: pty.master,
            input,
        },
    );

    let uscita = output.clone();
    let lettura = thread::spawn(move || {
        let mut buffer = [0; 16 * 1024];
        while let Ok(letti @ 1..) = lettore.read(&mut buffer) {
            let dati = InvokeResponseBody::Raw(buffer[..letti].to_vec());
            if output.send(dati).is_err() {
                break;
            }
        }
    });

    // ConPTY non chiude l'output quando la shell termina: lo fa solo quando si
    // elimina il terminale, e a quel punto finisce anche il thread di lettura.
    thread::spawn(move || {
        let codice = shell.wait().map_or(1, |stato| stato.exit_code());
        let chiuso = app.state::<Terminali>().aperti.lock().unwrap().remove(&id);
        drop(chiuso);
        let _ = lettura.join();
        let _ = uscita.send(InvokeResponseBody::Json(codice.to_string()));
    });

    Ok(id)
}

// Se il terminale si è già chiuso, questi comandi non fanno nulla.

#[tauri::command]
pub fn scrivi_terminale(terminali: State<Terminali>, id: u32, dati: String) {
    terminali.scrivi(id, dati.into_bytes());
}

#[tauri::command]
pub fn ridimensiona_terminale(
    terminali: State<Terminali>,
    id: u32,
    colonne: u16,
    righe: u16,
) -> Result<(), String> {
    match terminali.aperti.lock().unwrap().get(&id) {
        Some(terminale) => terminale
            .master
            .resize(dimensione(colonne, righe))
            .map_err(|e| e.to_string()),
        None => Ok(()),
    }
}

/// Eliminare il terminale fa terminare anche la shell e i suoi programmi.
#[tauri::command]
pub fn chiudi_terminale(terminali: State<Terminali>, id: u32) {
    let chiuso = terminali.aperti.lock().unwrap().remove(&id);
    // La chiusura può attendere che l'output sia letto tutto: non deve fermare
    // la finestra.
    thread::spawn(move || drop(chiuso));
}
