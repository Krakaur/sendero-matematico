# Sendero · fase 2 · métricas de un dispositivo Android por ADB.
# Uso: .\adb-metricas.ps1 -Etiqueta inicio-copa -Paquete com.android.chrome -Salida C:\ruta\corrida01
# Paquetes habituales: com.android.chrome (web) y org.krakaur.sendero (APK).
# Escribe cada medición en un archivo (la captura de la consola puede perderse).
param(
  [Parameter(Mandatory=$true)][string]$Etiqueta,
  [string]$Paquete = 'com.android.chrome',
  [string]$Salida = (Join-Path $PWD 'metricas'),
  # adb no está en el PATH de Laptop-DHK: se usa la ruta completa del SDK si existe.
  [string]$Adb = $(if (Test-Path "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe") { "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" } else { 'adb.exe' }),
  [int]$VideoSegundos = 0
)
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force -Path $Salida | Out-Null
$t = Get-Date -Format 'yyyyMMdd-HHmmss'
$base = Join-Path $Salida "$t-$Etiqueta"
& $Adb devices -l *> "$base-dispositivos.txt"
& $Adb shell getprop ro.product.model *> "$base-modelo.txt"
& $Adb shell dumpsys gfxinfo $Paquete *> "$base-gfxinfo.txt"
& $Adb shell dumpsys meminfo $Paquete *> "$base-meminfo.txt"
& $Adb shell dumpsys cpuinfo *> "$base-cpuinfo.txt"
& $Adb shell dumpsys thermalservice *> "$base-termico.txt"
& $Adb shell dumpsys battery *> "$base-bateria.txt"
& $Adb exec-out screencap -p > "$base-pantalla.png"
if ($VideoSegundos -gt 0) {
  & $Adb shell screenrecord --time-limit $VideoSegundos /sdcard/sendero-clip.mp4
  & $Adb pull /sdcard/sendero-clip.mp4 "$base-clip.mp4" *> $null
  & $Adb shell rm /sdcard/sendero-clip.mp4
}
# Reinicia los contadores de cuadros para que la siguiente medición sea del tramo nuevo.
& $Adb shell dumpsys gfxinfo $Paquete reset *> $null
"listo $base" | Out-File -Encoding utf8 (Join-Path $Salida 'ultimo.txt')
