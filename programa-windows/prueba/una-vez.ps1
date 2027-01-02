$k = "HKLM:\SOFTWARE\Policies\Microsoft\Edge"; New-Item $k -Force | Out-Null
Set-ItemProperty $k WebAppInstallForceList '[{"url":"https://pieromusica.github.io/estudio-musical/","create_desktop_shortcut":true,"default_launch_container":"window"}]'; Set-ItemProperty $k HideFirstRunExperience 1 -Type DWord
Start-Process msedge "about:blank"; $l = $null
for ($i = 0; $i -lt 60 -and -not $l; $i++) { Start-Sleep 1; $l = Get-ChildItem ([Environment]::GetFolderPath("Desktop")), ([Environment]::GetFolderPath("CommonDesktopDirectory")), ([Environment]::GetFolderPath("Programs")) -Recurse -Filter "Estudio*.lnk" | select -First 1 }
if (-not $l) { Write-Host "no se instaló"; exit 0 }
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($l.FullName); Write-Host "acceso: $($l.FullName) -> $($s.TargetPath) $($s.Arguments)"
$exe = "$env:LOCALAPPDATA\Programs\SpotifyAEstudioMusical\SpotifyAEstudioMusical.exe"
Start-Process "salida\Instalar-Spotify-a-Estudio-Musical.exe" "/S" -Wait; Start-Process (Resolve-Path "prueba\salida\Spotify.exe").Path '"Ana - Prueba instalada"'; Start-Process $exe "/inicio"; Start-Sleep 4
Start-Process $exe; Start-Sleep 12
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | % CommandLine | ? { $_ -match "titulo=" } | % { Write-Host "comando: $_" }
Get-Process msedge | ? MainWindowTitle | % { Write-Host "ventana: $($_.MainWindowTitle)" }
Get-Process msedge | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2
$h = "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\History"; $t = [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($h)); if (Test-Path "$h-wal") { $t += [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes("$h-wal")) }
Write-Host "historial con la canción: $($t.Contains('?titulo=Prueba%20instalada'))"
