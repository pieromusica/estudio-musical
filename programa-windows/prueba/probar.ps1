# Instala el programa de verdad y comprueba qué dirección abre en Edge. Corre en GitHub (.github/workflows/programa-windows.yml)
$ErrorActionPreference = "Stop"; $fallas = 0
function Espero($ok, $que) { if ($ok) { Write-Host "bien   $que" } else { Write-Host "::error::FALLA $que"; $script:fallas++ } }
Add-Type -Namespace W -Name T -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte t, byte s, uint f, UIntPtr x);'
function Apretar { 0x11, 0x12, 0x4D | % { [W.T]::keybd_event($_, 0, 0, [UIntPtr]::Zero) }; 0x4D, 0x12, 0x11 | % { [W.T]::keybd_event($_, 0, 2, [UIntPtr]::Zero) } }
function Limpiar { Get-Process msedge, Spotify -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2 }
function Abierta($seg = 12) { for ($i = 0; $i -lt $seg * 2; $i++) { $c = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | % CommandLine | ? { $_ -match 'estudio-musical/\?(titulo=[^" ]*)' } | select -First 1; if ($c) { $null = $c -match 'estudio-musical/\?(titulo=[^" ]*)'; return $Matches[1] }; Start-Sleep -Milliseconds 500 }; return "nada" }
$dir = "$env:LOCALAPPDATA\Programs\SpotifyAEstudioMusical"; $exe = "$dir\SpotifyAEstudioMusical.exe"; $run = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
$falso = (Resolve-Path "prueba\salida\Spotify.exe").Path

Start-Process "salida\Instalar-Spotify-a-Estudio-Musical.exe" "/S" -Wait
Espero (Test-Path $exe) "se instala"
Espero ((Get-ItemProperty $run).EstudioMusicalSpotify -eq "`"$exe`" /inicio") "queda para arrancar con Windows"
Start-Process $exe "/inicio"; Start-Sleep 4
Espero (@(Get-Process SpotifyAEstudioMusical -ErrorAction SilentlyContinue).Count -eq 1) "queda abierto"

Limpiar; Start-Process $exe; $r = Abierta 5
Espero ($r -eq "nada") "sin Spotify no abre nada: $r"
Start-Process $falso '"Spotify Premium"'; Start-Sleep 3; Start-Process $exe; $r = Abierta 5
Espero ($r -eq "nada") "con Spotify sin canción no abre nada: $r"

Limpiar; Start-Process $falso '"Los Nadies - Ventana & prueba - En vivo"'; Start-Sleep 3; Start-Process $exe; $r = Abierta
Espero ($r -eq "titulo=Ventana%20%26%20prueba%20-%20En%20vivo&artista=Los%20Nadies") "por el título de la ventana: $r"

Limpiar; Start-Process $falso '"Spotify Premium" "Canción del ñandú \"2\" & más" "Ana, Beto"'; Start-Sleep 4; Start-Process $exe; $r = Abierta
Espero ($r -eq "titulo=Canci%C3%B3n%20del%20%C3%B1and%C3%BA%20%222%22%20%26%20m%C3%A1s&artista=Ana%2C%20Beto") "por los controles multimedia, en pausa: $r"

Get-Process msedge -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2; Apretar; $r = Abierta
Espero ($r -like "titulo=Canci*") "con Ctrl + Alt + M: $r"

# La app instalada: manda a ese acceso directo, con la dirección o con el número de app
$edge = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe")."(default)"; $sh = New-Object -ComObject WScript.Shell; $app = "https://pieromusica.github.io/estudio-musical/"
function Acceso($carpeta, $arg) { $l = $sh.CreateShortcut("$carpeta\Estudio Musical.lnk"); $l.TargetPath = $edge; $l.Arguments = $arg; $l.Save() }
function Comando { for ($i = 0; $i -lt 24; $i++) { $c = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | % CommandLine | ? { $_ -match "titulo=" } | select -First 1; if ($c) { return $c }; Start-Sleep -Milliseconds 500 }; return "nada" }
$cerrarEdge = { Get-Process msedge -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2 }
& $cerrarEdge; Acceso ([Environment]::GetFolderPath("Programs")) "--profile-directory=Default --app-id=abcdefghijklmnopabcdefghijklmnop"; Start-Process $exe; $r = Comando
Espero ($r -match "--app-id=abcdefghijklmnopabcdefghijklmnop" -and $r -match "--app-launch-url-for-shortcuts-menu-item=https://pieromusica.github.io/estudio-musical/\?titulo=Canci") "en la app instalada desde el navegador: $r"
& $cerrarEdge; Acceso ([Environment]::GetFolderPath("Desktop")) "--app=$app"; Start-Process $exe; $r = Comando
Espero ($r -match "--app=https://pieromusica.github.io/estudio-musical/\?titulo=Canci[^ ]*&artista=Ana" -and $r -notmatch "app-id") "en la app del acceso directo del escritorio: $r"
& $cerrarEdge
Remove-Item "$([Environment]::GetFolderPath("Desktop"))\Estudio Musical.lnk", "$([Environment]::GetFolderPath("Programs"))\Estudio Musical.lnk"

Start-Process "salida\Instalar-Spotify-a-Estudio-Musical.exe" "/S" -Wait
Espero (Test-Path $exe) "se puede reinstalar encima con el programa abierto"
Limpiar; Start-Process $exe "/inicio"; Start-Sleep 2; Start-Process "$dir\Desinstalar.exe" "/S" -Wait; Start-Sleep 6
Espero (-not (Test-Path $dir)) "al desinstalar no queda la carpeta"
Espero (-not (Get-ItemProperty $run).EstudioMusicalSpotify) "ni el arranque con Windows"
if ($fallas) { Write-Host "$fallas fallas"; exit 1 } else { Write-Host "todo bien" }
