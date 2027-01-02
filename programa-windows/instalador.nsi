; Instalador de "Spotify a Estudio Musical". Compilar (primero el programa):
;   dotnet build programa.csproj -c Release -o salida && makensis instalador.nsi
; Instala sólo para este usuario, sin permisos de administrador.
Unicode true
!include "MUI2.nsh"
!define NOMBRE "Spotify a Estudio Musical"
!define EXE "SpotifyAEstudioMusical.exe"
!define DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\EstudioMusicalSpotify"
!define INICIO "Software\Microsoft\Windows\CurrentVersion\Run"
Name "${NOMBRE}"
OutFile "salida\Instalar-Spotify-a-Estudio-Musical.exe"
InstallDir "$LOCALAPPDATA\Programs\SpotifyAEstudioMusical"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "icono.ico"
!define MUI_UNICON "icono.ico"
!define MUI_WELCOMEPAGE_TITLE "${NOMBRE}"
!define MUI_WELCOMEPAGE_TEXT "Queda junto al reloj de Windows. Con Ctrl + Alt + M, o con un clic en su ícono, manda a Estudio Musical la canción que suena en el programa de Spotify.$\r$\n$\r$\nNo pide claves ni permisos de administrador."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrirlo ahora"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

Section "El programa" S1
  SectionIn RO
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Pop $0
  Sleep 500
  SetOutPath "$INSTDIR"
  File "salida\${EXE}"
  File "salida\${EXE}.config"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\${NOMBRE}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${DESINST}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${DESINST}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${DESINST}" "DisplayVersion" "1.1"
  WriteRegStr HKCU "${DESINST}" "Publisher" "Estudio Musical"
  WriteRegStr HKCU "${DESINST}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${DESINST}" "NoRepair" 1
SectionEnd
Section "Arrancar con Windows" S2
  WriteRegStr HKCU "${INICIO}" "EstudioMusicalSpotify" '"$INSTDIR\${EXE}" /inicio'
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Pop $0
  Sleep 500
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\${EXE}.config"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${NOMBRE}.lnk"
  DeleteRegValue HKCU "${INICIO}" "EstudioMusicalSpotify"
  DeleteRegKey HKCU "Software\EstudioMusicalSpotify"
  DeleteRegKey HKCU "${DESINST}"
SectionEnd
