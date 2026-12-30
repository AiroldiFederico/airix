# Roadmap

Progetto a tempo perso: nessuna data, un passo alla volta.

## Fase 0: fondamenta
- [x] Nome, licenza, documentazione iniziale
- [x] Scheletro Tauri che si compila e apre una finestra
- [x] Controlli automatici su GitHub Actions

## Fase 1: usabile (0.1)
- [x] Un terminale PowerShell funzionante
- [x] Ridimensionamento corretto
- [x] Profili PowerShell e WSL
- [x] Copia e incolla
- [x] Pannelli divisibili
- [x] Pannelli ridimensionabili trascinando il bordo
- [x] Sessioni nella barra laterale
- [x] Scorciatoie in stile Tilix

## Fase 2: come Tilix (0.2)
- [x] Input sincronizzato
- [x] Layout salvati
- [x] Trascinamento dei pannelli
- [x] Ricerca nello storico
- [x] Temi
- [x] Finestra a tendina (Quake)

## Fase 3: rifiniture (1.0)
- [x] Integrazione con PowerShell e bash (cartella corrente, fine comando)
- [x] Notifiche a fine comando
- [x] Guida dentro l'app: voce "Come funziona" nel menu del clic destro, che mostra
  in un pannello tutti i comandi e le funzioni con illustrazioni ASCII; si apre
  da sola al primo avvio
- [x] Segnalibri: cartelle, comandi e connessioni da richiamare con Ctrl+Shift+B
- [x] Trigger: azioni quando nell'output compare un testo
- [x] Barra del titolo integrata, con schede in alto, a sinistra o nessuna
- [x] Preferenze grafiche: carattere, dimensione, interlinea, cursore, storico
- [x] Altri temi, con lo schema colori del terminale separato dal tema
- [x] Installer

## Dopo la 1.0 (1.1)
- [x] Aggiornamento automatico all'avvio, con installer firmati
- [x] Segnalibri nella barra laterale, con gruppi, rinomina e trascinamento
- [x] Input sincronizzato pannello per pannello
- [x] Dividi e chiudi i pannelli dal menu del clic destro
- [x] Copia e incolla affidabili, `Ctrl+C` e `Ctrl+V` come in Windows Terminal

## Dopo la 1.1 (1.2)
- [x] Pillola in ogni pannello con la shell, il container o il server, e badge
- [x] Container Docker di WSL nella scelta della shell
- [x] Gruppi di segnalibri annidati
- [x] Rinomina delle sessioni, orario dei comandi, scelta del carattere da elenco

## Dopo la 1.2 (1.3)
- [x] Finestra sempre in primo piano, con la puntina nella barra del titolo
- [x] Altri temi scuri: Airix notte, Rosé Pine, Kanagawa, Ayu, Everforest
- [x] Correzioni a incolla, clic e scorrimento dello storico

## Dopo la 1.3 (1.4)
- [x] Incolla di immagini e file, anche con la rotella
- [x] Pulsanti per dividere e per i layout nella barra del titolo
- [x] Connessioni ssh riaperte dai layout
- [x] Righe fissate, con le freccette per tornarci
- [x] Icona accanto all'orologio con i segnalibri

## Dopo la 1.4 (1.5)
- [x] Pulsante per chiudere ogni pannello
- [x] Barra laterale ridimensionabile
- [x] Esporta e importa i segnalibri
- [x] Nuovo logo

## Dopo la 1.7 (1.8)
- [x] Interfaccia in inglese, francese e spagnolo
- [x] Ordine di segnalibri e gruppi dal clic destro
- [ ] Link per le donazioni
- [ ] Pagina su X con gli aggiornamenti
- [x] README in inglese

## Dopo la 1.9
- [x] Guida animata dentro l'app
- [x] Titoli automatici delle sessioni
- [x] Elenco dei suggerimenti con Tab, PowerShell 7 con quelli della cronologia
- [ ] GIF nel README

## Extra

Idee da fare quando capita, fuori dalle fasi.

- [x] Badge: un'etichetta del pannello, per esempio
  "PRODUZIONE", per non confondere i pannelli
- [x] Password nel Gestore credenziali di Windows, da inserire nel terminale senza
  scriverle
