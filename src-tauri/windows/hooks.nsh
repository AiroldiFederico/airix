; La scelta della lingua, prima di tutto il resto: chi la legge non ne ha ancora una.
!define MUI_LANGDLL_WINDOWTITLE "Airix"
!define MUI_LANGDLL_INFO "Language / Lingua / Langue / Idioma"

; Dopo un aggiornamento la barra delle applicazioni può mostrare ancora il logo
; vecchio, preso dalla cache di Windows: qui si chiede di rileggere le icone.
!macro NSIS_HOOK_POSTINSTALL
  ; SHCNE_UPDATEITEM, con SHCNF_PATHW | SHCNF_FLUSH
  System::Call 'shell32::SHChangeNotify(i 0x2000, i 0x1005, w "$INSTDIR\${MAINBINARYNAME}.exe", p 0)'
  System::Call 'shell32::SHChangeNotify(i 0x2000, i 0x1005, w "$SMPROGRAMS\${PRODUCTNAME}.lnk", p 0)'
  ; SHCNE_ASSOCCHANGED, con SHCNF_FLUSH
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)'
  ; L'installer è a 32 bit: a ie4uinit, che è solo a 64, si arriva da Sysnative.
  ; Se fallisce, l'installazione è comunque riuscita: l'esito si ignora.
  nsExec::Exec /TIMEOUT=5000 '"$WINDIR\Sysnative\ie4uinit.exe" -show'
  Pop $0
!macroend
