# Changelog

Formato basato su [Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/);
versioni secondo [Semantic Versioning](https://semver.org/lang/it/).

## [Non rilasciato]

### Aggiunto
- Clic destro sul `+`: sceglie la shell della nuova sessione, anche PowerShell come
  amministratore, riconoscibile dallo scudo. Usa il `sudo` di Windows 11.

### Cambiato
- Con PowerShell 7 installata, la scelta della shell non mostra più anche la 5.1: si apre
  con il clic destro sul `+`.

### Corretto
- Un clic su un link lo apre nel browser, senza avvisi e senza `Ctrl`. Vale anche per gli
  indirizzi scritti per esteso, che prima non si potevano cliccare; con il mouse sopra, in
  basso a sinistra si legge dove porta il link.

## [1.11.0] - 2026-12-30

### Aggiunto
- Le sessioni prendono da sole un titolo: il programma o il comando in esecuzione, il
  server dopo un `ssh`, altrimenti la cartella. Il nome dato rinominandole vince sempre;
  lasciandolo vuoto torna quello automatico.
- `Tab` in PowerShell e bash mostra l'elenco dei suggerimenti e lo scorre, invece di
  provarli uno alla volta alla cieca.
- PowerShell 7 nella scelta della shell, se è installata. Mentre scrivi suggerisce in
  grigio i comandi della cronologia: `→` accetta, `F2` li mostra in elenco.

## [1.10.0] - 2026-12-30

### Aggiunto
- Guida animata (`F1`): pannelli, sessioni, layout, segnalibri, input sincronizzato e
  trigger, ciascuno con una piccola finestra di Airix che mostra i comandi. L'elenco di
  prima è nella sezione Tutti i comandi.

### Corretto
- A volte un pannello si riempiva di numeri e smetteva di rispondere: succedeva quando il
  canale tra la finestra e la shell passava al suo modo di riserva.

## [1.9.0] - 2026-12-30

### Aggiunto
- Conferma prima di chiudere un pannello, una sessione o la finestra con delle shell
  aperte, con i comandi in esecuzione. Si spegne in Preferenze → Chiedi conferma prima di
  chiudere.

## [1.8.0] - 2026-12-28

### Aggiunto
- Airix in inglese, francese e spagnolo, oltre all'italiano: la lingua si sceglie
  all'installazione e si cambia quando si vuole in Preferenze → Lingua, senza riavviare e
  senza chiudere le shell. Chi aggiorna resta in italiano.
- Clic destro su un segnalibro o su un gruppo → Sposta su e Sposta giù, per metterli in
  ordine.
- Il README è anche in inglese.

## [1.7.0] - 2026-12-28

### Aggiunto
- Preferenze → Shell dei segnalibri aperti dall'icona: si può scegliere una
  distribuzione WSL al posto di PowerShell, per esempio per gli `ssh` configurati in Ubuntu.

### Cambiato
- Tema Airix notte: lo sfondo del terminale è più scuro e neutro, senza la tinta blu.

## [1.6.0] - 2026-12-28

### Aggiunto
- Segnalibri da completare: con `{?}` nel comando, Airix lo scrive senza eseguirlo e
  mette il cursore in quel punto.

### Cambiato
- La X che chiude un pannello è rotonda e allineata a quella della finestra.
- Una sessione nuova prende il nome della macchina o della shell in cui si trova, al
  posto di "Sessione 1", e lo aggiorna dopo un `ssh`. Un nome scelto ha la precedenza.

### Corretto
- Con tante schede aperte resta sempre uno spazio libero, prima dei pulsanti della
  finestra, da cui trascinarla.
- Dopo un aggiornamento che cambia il logo, la barra delle applicazioni non resta più
  con quello vecchio: l'installer fa rileggere le icone a Windows.

## [1.5.0] - 2026-12-28

### Aggiunto
- Un pulsante in alto a destra in ogni pannello lo chiude; compare passandoci sopra
  con il mouse.
- La barra laterale si allarga e si stringe trascinandone il bordo; il doppio clic
  torna alla larghezza predefinita.
- I segnalibri si esportano in un file e si importano da un file, dal `+` accanto a
  Segnalibri. L'importazione aggiunge, senza sostituire quelli che ci sono.

### Cambiato
- Nuovo logo: un teschio di dinosauro che è anche una A, bianco e senza sfondo, più
  visibile nella barra delle applicazioni e accanto all'orologio.

### Corretto
- Trascinare segnalibri e gruppi con il mouse ora funziona: su Windows il
  trascinamento non arrivava alla barra.

## [1.4.0] - 2026-12-28

### Aggiunto
- Password nel Gestore credenziali di Windows: `Ctrl+Shift+P` o clic destro →
  Password… ne inserisce una nel terminale, per esempio per `sudo` o `ssh`, senza
  scriverla. Se la shell aspetta un comando non la inserisce, per non mostrarla.
- `Ctrl+V` incolla anche le immagini, per esempio uno screenshot in Claude Code:
  Airix le salva in un PNG e ne incolla il percorso. Vale anche per i file
  copiati da Esplora file.
- Il clic con la rotella dentro un pannello incolla.
- Nella barra del titolo, i pulsanti per dividere il pannello a destra o in basso e
  quello dei layout salvati.
- I layout ricordano le connessioni in corso, come `ssh utente@server` o una shell
  in un container, e le riaprono da sole.
- Righe fissate: clic destro → Fissa questa riga la evidenzia, e una freccetta ci
  riporta quando è scorsa via.
- Icona accanto all'orologio: con il clic destro mostra i segnalibri e ne apre uno
  in una sessione nuova, anche con la finestra chiusa. Può avviarsi con Windows.

### Cambiato
- Menu del clic destro più corto: tema, schede, primo piano, finestra a tendina e
  notifiche ora stanno tutti nelle Preferenze (`Ctrl+,`).
- Chiudendo la finestra le shell si chiudono come prima, ma Airix resta nell'icona
  accanto all'orologio: per uscire del tutto, clic destro → Esci.
- Avviando Airix quando è già aperto torna in primo piano la sua finestra, invece di
  aprirne un'altra.

## [1.3.0] - 2026-12-26

### Aggiunto
- Sempre in primo piano: la puntina nella barra del titolo, `Ctrl+Alt+P` o il
  clic destro tengono Airix sopra alle altre finestre.
- Cinque temi scuri: Airix notte, Rosé Pine, Kanagawa, Ayu scuro, Everforest scuro.

### Corretto
- Leggendo lo storico, la vista non salta più in cima quando un programma, come
  Claude Code, cancella e riscrive tutto il suo output.
- `Ctrl+V` tenuto premuto incolla una volta sola.
- Il clic destro apre solo il menu di Airix: non arriva più anche ai programmi che
  usano il mouse, che potevano incollare a loro volta.
- Dopo un programma chiuso male o un `ssh` caduto, la rotella e i clic non
  scrivono più caratteri nel prompt.
- Ridimensionando un pannello mentre si legge lo storico, la rotella non fa più
  un salto.

## [1.2.0] - 2026-12-22

### Aggiunto
- Una pillola in alto a destra di ogni pannello dice dove si trova: la shell, il
  container o `utente@server` dopo un `ssh`. Col mouse vicino sbiadisce; si
  spegne nelle preferenze.
- Badge: dal clic destro → Badge… un'etichetta per il pannello, per esempio
  "PRODUZIONE", in evidenza nella pillola. I layout salvati la ricordano.
- Le sessioni si rinominano con un doppio clic sul nome: nella scheda, nella
  barra laterale o, senza schede, al centro della barra del titolo.
- Passando il mouse sulla barretta verde o rossa accanto a un comando si vedono
  l'ora in cui è partito, quella in cui è finito, la durata e il codice d'errore.
- Si vede sempre dove si trova il pannello attivo: la shell, o `utente@server`
  dopo un `ssh`, accanto al nome della sessione nella scheda, nella barra
  laterale, nella barra del titolo e nella barra delle applicazioni.
- Container Docker nella scelta della shell: sotto ogni distribuzione WSL avviata
  compaiono i suoi container attivi, raggruppati per progetto di docker compose;
  scegliendone uno si apre direttamente la sua shell. I layout li ricordano.
- Gruppi di segnalibri uno dentro l'altro: si trascina un gruppo dentro un
  altro, o si crea un sottogruppo dal clic destro. Nel modulo il gruppo si
  scrive come percorso, `Lavoro/Clienti`.

### Cambiato
- Nelle preferenze il carattere si sceglie da un elenco a tendina, senza
  scriverlo: ci sono tutti i caratteri a spaziatura fissa installati in Windows,
  non più solo quelli più diffusi.

## [1.1.0] - 2026-12-21

### Aggiunto
- Aggiornamento automatico: all'avvio Airix controlla se su GitHub c'è una
  versione nuova e la propone; con "Aggiorna ora" la scarica, ne verifica la
  firma, la installa e si riapre. Si spegne nelle preferenze, dove si può anche
  cercare un aggiornamento a mano.
- `Ctrl+C` copia se c'è del testo selezionato, altrimenti interrompe il comando;
  `Ctrl+V` incolla. Come in Windows Terminal.
- Nel menu del clic destro: Dividi a destra, Dividi in basso e Chiudi pannello,
  voci raccolte in gruppi e le scorciatoie scritte accanto a ciascuna.
- Segnalibri nella barra laterale (`F12`), divisi in gruppi richiudibili: clic
  per usarli, doppio clic per rinominarli, trascinamento per spostarli, clic
  destro per modificarli, spostarli o eliminarli. Il modulo ha anche il gruppo.

### Cambiato
- L'input sincronizzato si accende pannello per pannello dal clic destro: ciò
  che si scrive arriva solo ai pannelli sincronizzati. `Ctrl+Alt+S` sincronizza
  o stacca tutti i pannelli della sessione.

### Corretto
- Copia e incolla passano dagli appunti di Windows: prima la copia poteva non
  riuscire e l'incolla dal menu chiedeva un permesso.
- `Ctrl+C` interrompe di nuovo i programmi in esecuzione, come `ping`, anche se
  Airix è stato avviato da un programma che ignora `Ctrl+C`.

## [1.0.0] - 2026-12-21

Prima versione completa: fine della fase 3 della roadmap.

### Aggiunto
- Installer per Windows: si installa per l'utente, senza permessi da
  amministratore, con il collegamento nel menu Start e la disinstallazione da
  Impostazioni → App.
- Cartella corrente: PowerShell e bash la comunicano ad Airix a ogni prompt.
  Dividendo un pannello il nuovo si apre nella stessa cartella, se ha la stessa
  shell, e i layout salvati ricordano la cartella di ogni pannello.
- Fine dei comandi: accanto a ogni comando finito una barretta verde o rossa
  secondo l'esito, ripetuta nel righello a destra; `Ctrl+Shift+↑` e
  `Ctrl+Shift+↓` saltano da un comando all'altro nello storico.
- Barra del titolo integrata, nei colori del tema, al posto di quella di
  Windows. Le sessioni si vedono come schede in alto, nella barra laterale o
  per niente, a scelta dal clic destro → Schede…
- Guida dentro l'app con `F1` o dal clic destro → Come funziona: tutti i comandi
  con illustrazioni ASCII, in una sessione sua. Si apre da sola al primo avvio.
- Notifiche a fine comando: un comando di almeno 10 secondi che finisce mentre
  Airix non è in primo piano manda una notifica di Windows con esito, riga del
  comando e durata. Si spengono dal clic destro.
- Segnalibri con `Ctrl+Shift+B` o dal clic destro: cartelle, comandi e
  connessioni salvati con un nome, da cercare e usare nel pannello attivo.
- Trigger dal clic destro: quando nell'output compare un testo, o una
  espressione regolare tra barre, la riga si colora o arriva una notifica.
- Preferenze con `Ctrl+,` o dal clic destro: carattere, dimensione del testo,
  interlinea, cursore, righe di storico, tema e schede, applicati subito.
  `Ctrl+rotella` cambia la dimensione del testo, `Ctrl+0` la riporta a 14.
- Nove temi nuovi: Dracula, Nord, Gruvbox scuro, One Dark, Monokai, Tokyo Night,
  Catppuccin Mocha e Latte, GitHub chiaro.
- Schema colori del terminale nelle preferenze: i colori del solo terminale
  presi da un altro tema, separati da quelli dell'interfaccia.
- Il carattere si sceglie scrivendone il nome, con i suggerimenti dei caratteri
  a spaziatura fissa installati.

### Corretto
- Il righello a destra del terminale non ha più un bordo bianco.

## [0.2.0] - 2026-12-21

Come Tilix: fine della fase 2 della roadmap.

### Aggiunto
- Ricerca nello storico del pannello con `Ctrl+Shift+F` o dal menu del clic
  destro: risultati evidenziati, contatore, `Invio` e `Maiusc+Invio` per
  scorrerli.
- Input sincronizzato con `Ctrl+Alt+S` o dal menu del clic destro: ciò che si
  scrive in un pannello arriva a tutti quelli della sessione.
- Temi: Airix scuro, Airix chiaro, Solarized scuro e Solarized chiaro, da
  scegliere con il clic destro → Tema…; la scelta resta alle aperture successive.
- Layout salvati: `Ctrl+Shift+S` salva divisioni, proporzioni e shell dei
  pannelli della sessione, `Ctrl+Shift+O` li riapre in una nuova sessione.
- Pannelli spostabili trascinando la maniglia in alto: accanto a un altro
  pannello, da un lato a scelta, o al suo posto scambiandoli.
- Finestra a tendina (Quake) dal menu del clic destro: `Win+\` la mostra e la
  nasconde da qualunque programma, sullo schermo in cui c'è il mouse.

## [0.1.0] - 2026-12-18

Prima versione usabile: fine della fase 1 della roadmap.

### Aggiunto
- Documentazione iniziale, roadmap e licenza.
- Scheletro dell'app Tauri: si apre una finestra che mostra la versione.
- Controlli automatici su GitHub Actions: interfaccia, formattazione e clippy.
- Un terminale PowerShell che riempie la finestra e ne segue le dimensioni.
- Scelta della shell all'avvio: PowerShell o una distribuzione WSL.
- Copia con `Ctrl+Shift+C` e incolla con `Ctrl+Shift+V`.
- Pannelli: `Ctrl+Alt+R` divide a destra, `Ctrl+Alt+D` in basso, `Ctrl+Shift+W`
  chiude, `Alt+frecce` passa da uno all'altro.
- Pannelli ridimensionabili trascinando il bordo; il doppio clic li riporta a metà.
- Sessioni nella barra laterale: `Ctrl+Shift+T` ne apre una, `Ctrl+PagSu` e
  `Ctrl+PagGiù` passano da una all'altra, `F12` mostra o nasconde la barra.
- Guida ai comandi.
- Logo e icona dell'app.
- Menu del clic destro con Copia e Incolla, al posto di quello del browser.

### Corretto
- F5 e Ctrl+R fuori dal terminale non ricaricano più la finestra, che chiudeva
  tutte le shell.
