# Levanta Data Piano en la laptop (servidor local) para la demo del salón, sin depender del internet del CBTIS.
# Uso, desde la raíz del proyecto:  powershell -ExecutionPolicy Bypass -File exposicion/demo/iniciar_demo.ps1
# Luego abre http://localhost:4173 en Chrome o Edge. Para detenerlo: Ctrl+C.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..\..')

# Compila la app si falta o si el código cambió después de la última compilación, para no mostrar una versión vieja
# (la primera vez hace falta internet si faltan dependencias)
$compilada = Get-Item 'dist\index.html' -ErrorAction SilentlyContinue
$codigo = Get-ChildItem 'src', 'public', 'index.html', 'vite.config.ts', 'package.json' -Recurse -File | Sort-Object LastWriteTime | Select-Object -Last 1
if (-not $compilada -or $codigo.LastWriteTime -gt $compilada.LastWriteTime) {
  if (-not (Test-Path 'node_modules')) { pnpm install }
  pnpm build
}

Write-Host ''
Write-Host 'Data Piano en http://localhost:4173  (Ctrl+C para detener)'
Write-Host "Video de la demo: $(Resolve-Path 'exposicion\demo\cancion_demo.mp4')"
Write-Host ''
pnpm preview --port 4173 --strictPort
