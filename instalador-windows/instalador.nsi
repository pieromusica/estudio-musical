; Instalador de Estudio Musical para Windows (NSIS 3).
; Compilar: makensis instalador.nsi  ->  Instalar-Estudio-Musical.exe
; Instala sin permisos de administrador: un acceso directo (escritorio y menú Inicio)
; que abre la app en ventana propia con Chrome o Edge (--app). Así siguen andando
; teclado MIDI, carpeta conectada, Spotify y la cuenta, y los datos son los mismos
; que en el navegador.

Unicode true
!define NOMBRE "Estudio Musical"
!define VERSION "1.0.0"
!define URL "https://pieromusica.github.io/estudio-musical/"
!define CLAVE_DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\EstudioMusical"

Name "${NOMBRE}"
OutFile "Instalar-Estudio-Musical.exe"
InstallDir "$LOCALAPPDATA\${NOMBRE}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
Icon "estudio-musical.ico"
UninstallIcon "estudio-musical.ico"
BrandingText "${NOMBRE} ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NOMBRE}"
VIAddVersionKey "FileDescription" "Instalador de ${NOMBRE}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "PIERO"

!include "MUI2.nsh"
!define MUI_ICON "estudio-musical.ico"
!define MUI_UNICON "estudio-musical.ico"
!define MUI_WELCOMEPAGE_TITLE "Instalar ${NOMBRE}"
!define MUI_WELCOMEPAGE_TEXT "Se va a crear el acceso directo de ${NOMBRE} en el escritorio y en el menú Inicio.$\r$\n$\r$\nLa app se abre en su propia ventana, con el teclado MIDI, la carpeta conectada, Spotify y tu cuenta funcionando igual que en el navegador.$\r$\n$\r$\nNo hacen falta permisos de administrador."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Abrir ${NOMBRE} ahora"
!define MUI_FINISHPAGE_RUN_FUNCTION Abrir
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

Var Navegador

; Busca Chrome y si no Edge (los dos soportan MIDI y carpetas). Deja la ruta en $Navegador.
Function BuscarNavegador
  StrCpy $Navegador ""
  ReadRegStr $Navegador HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  StrCmp $Navegador "" 0 listo
  ReadRegStr $Navegador HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  StrCmp $Navegador "" 0 listo
  ReadRegStr $Navegador HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  StrCmp $Navegador "" 0 listo
  IfFileExists "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe" 0 +3
    StrCpy $Navegador "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe"
    Goto listo
  IfFileExists "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe" 0 listo
    StrCpy $Navegador "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe"
  listo:
  ; App Paths a veces guarda la ruta entre comillas.
  StrCpy $0 $Navegador 1
  StrCmp $0 '"' 0 +2
    StrCpy $Navegador $Navegador -1 1
FunctionEnd

Function Abrir
  ExecShell "open" "$INSTDIR\${NOMBRE}.lnk"
FunctionEnd

Section "Instalar"
  SetOutPath "$INSTDIR"
  File "estudio-musical.ico"
  Call BuscarNavegador
  StrCmp $Navegador "" sinNavegador
    CreateShortCut "$INSTDIR\${NOMBRE}.lnk" "$Navegador" '--app=${URL}' "$INSTDIR\estudio-musical.ico" 0 SW_SHOWNORMAL "" "Rutina, teoría, oído y composición"
    Goto atajos
  sinNavegador:
    ; Sin Chrome ni Edge: abre en el navegador predeterminado.
    CreateShortCut "$INSTDIR\${NOMBRE}.lnk" "$WINDIR\explorer.exe" "${URL}" "$INSTDIR\estudio-musical.ico"
  atajos:
  CopyFiles /SILENT "$INSTDIR\${NOMBRE}.lnk" "$DESKTOP"
  CopyFiles /SILENT "$INSTDIR\${NOMBRE}.lnk" "$SMPROGRAMS"

  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${CLAVE_DESINST}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${CLAVE_DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLAVE_DESINST}" "Publisher" "PIERO"
  WriteRegStr HKCU "${CLAVE_DESINST}" "DisplayIcon" "$INSTDIR\estudio-musical.ico"
  WriteRegStr HKCU "${CLAVE_DESINST}" "URLInfoAbout" "${URL}"
  WriteRegStr HKCU "${CLAVE_DESINST}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CLAVE_DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${CLAVE_DESINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  ; Solo borra los accesos directos: el progreso queda en tu cuenta y en el navegador.
  Delete "$DESKTOP\${NOMBRE}.lnk"
  Delete "$SMPROGRAMS\${NOMBRE}.lnk"
  Delete "$INSTDIR\${NOMBRE}.lnk"
  Delete "$INSTDIR\estudio-musical.ico"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${CLAVE_DESINST}"
SectionEnd
