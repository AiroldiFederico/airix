//! Finestra a tendina, come in Quake: sempre in primo piano,
//! occupa la parte alta dello schermo e una scorciatoia globale la mostra e la
//! nasconde da qualunque programma.

use std::ptr::null_mut;
use std::sync::mpsc;
use std::sync::Mutex;
use std::thread;

use tauri::{LogicalSize, PhysicalPosition, PhysicalSize, State, WebviewWindow};
use windows_sys::Win32::System::Threading::GetCurrentThreadId;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    MapVirtualKeyW, RegisterHotKey, UnregisterHotKey, MAPVK_VSC_TO_VK, MOD_NOREPEAT, MOD_WIN,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    GetMessageW, PostThreadMessageW, MSG, WM_HOTKEY, WM_QUIT,
};

use crate::lingua::testo;

/// Il tasto a sinistra di `1`: `\` sulla tastiera italiana, `` ` `` su quella
/// americana. Si indica con il codice fisico, che non dipende dalla lingua.
const CODICE_TASTO: u32 = 0x29;

/// Quota dell'altezza dello schermo occupata dalla tendina.
const ALTEZZA: f64 = 0.45;

/// Il thread che ascolta la scorciatoia, se la tendina è attiva.
#[derive(Default)]
pub struct Tendina(Mutex<Option<u32>>);

impl Tendina {
    /// Toglie la scorciatoia: il thread che la ascolta esce.
    pub fn ferma(&self) {
        if let Some(thread) = self.0.lock().unwrap().take() {
            unsafe { PostThreadMessageW(thread, WM_QUIT, 0, 0) };
        }
    }
}

/// Accende o spegne la modalità a tendina della finestra.
#[tauri::command]
pub fn imposta_tendina(
    finestra: WebviewWindow,
    tendina: State<Tendina>,
    attiva: bool,
) -> Result<(), String> {
    if attiva {
        let mut ascolto = tendina.0.lock().map_err(|errore| errore.to_string())?;
        if ascolto.is_none() {
            *ascolto = Some(ascolta_scorciatoia(finestra.clone())?);
        }
        (|| {
            finestra.set_always_on_top(true)?;
            finestra.set_skip_taskbar(true)?;
            mostra(&finestra)
        })()
    } else {
        tendina.ferma();
        (|| {
            finestra.set_always_on_top(false)?;
            finestra.set_skip_taskbar(false)?;
            finestra.set_size(LogicalSize::new(1000.0, 650.0))?;
            finestra.center()
        })()
    }
    .map_err(|errore| errore.to_string())
}

/// Registra `Win` + il tasto a sinistra di `1` in un thread che ne aspetta la
/// pressione; restituisce l'identificativo del thread.
fn ascolta_scorciatoia(finestra: WebviewWindow) -> Result<u32, String> {
    let (esito, registrata) = mpsc::channel();
    thread::spawn(move || unsafe {
        // La scorciatoia appartiene al thread che la registra, e i suoi
        // messaggi arrivano alla sua coda.
        let tasto = MapVirtualKeyW(CODICE_TASTO, MAPVK_VSC_TO_VK);
        if RegisterHotKey(null_mut(), 1, MOD_WIN | MOD_NOREPEAT, tasto) == 0 {
            let _ = esito.send(None);
            return;
        }
        let _ = esito.send(Some(GetCurrentThreadId()));
        let mut messaggio: MSG = std::mem::zeroed();
        while GetMessageW(&mut messaggio, null_mut(), 0, 0) > 0 {
            if messaggio.message == WM_HOTKEY {
                if let Err(errore) = alterna(&finestra) {
                    eprintln!("tendina: {errore}");
                }
            }
        }
        UnregisterHotKey(null_mut(), 1);
    });
    registrata.recv().ok().flatten().ok_or_else(|| {
        testo([
            "la scorciatoia Win+\\ è già usata da un altro programma",
            "the Win+\\ shortcut is already used by another program",
            "le raccourci Win+\\ est déjà utilisé par un autre programme",
            "el atajo Win+\\ ya lo usa otro programa",
        ])
        .into()
    })
}

/// Nasconde la tendina se è in primo piano, altrimenti la fa scendere.
fn alterna(finestra: &WebviewWindow) -> tauri::Result<()> {
    if finestra.is_visible()? && finestra.is_focused()? {
        finestra.hide()
    } else {
        mostra(finestra)
    }
}

/// Mette la tendina in alto sullo schermo in cui c'è il mouse e le dà la tastiera.
fn mostra(finestra: &WebviewWindow) -> tauri::Result<()> {
    let mouse = finestra.cursor_position()?;
    let schermo = match finestra.monitor_from_point(mouse.x, mouse.y)? {
        Some(schermo) => Some(schermo),
        None => finestra.current_monitor()?,
    };
    if let Some(schermo) = schermo {
        // Senza la barra delle applicazioni.
        let area = schermo.work_area();
        finestra.set_position(PhysicalPosition::new(area.position.x, area.position.y))?;
        finestra.set_size(PhysicalSize::new(
            area.size.width,
            (f64::from(area.size.height) * ALTEZZA) as u32,
        ))?;
    }
    finestra.unminimize()?;
    finestra.show()?;
    finestra.set_focus()
}
