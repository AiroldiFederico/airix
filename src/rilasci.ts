/**
 * Un file o un link lasciato sulla finestra farebbe aprire quello al WebView al
 * posto di Airix, chiudendo le shell: si accetta solo ciò che un elemento ha
 * già preso, come i segnalibri, o del testo in un campo.
 */
export function fermaRilasci(): void {
  const ferma = (evento: DragEvent) => {
    const campo = (evento.target as Element).matches?.("input");
    if (campo && !evento.dataTransfer?.types.includes("Files")) return;
    evento.preventDefault();
    if (evento.dataTransfer) evento.dataTransfer.dropEffect = "none";
  };
  addEventListener("dragover", ferma);
  addEventListener("drop", ferma);
}
