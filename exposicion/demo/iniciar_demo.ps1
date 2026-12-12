# Levanta Data Piano en la laptop (servidor local) para la demo del salón, sin depender del internet del CBTIS.
# Uso, desde la raíz del proyecto:  powershell -ExecutionPolicy Bypass -File exposicion/demo/iniciar_demo.ps1
# Luego abre http://localhost:4173 en Chrome o Edge. Para detenerlo: Ctrl+C.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..\..')

# Compila la app solo si no está compilada (la primera vez hace falta internet si faltan dependencias)
if (-not (Test-Path 'dist\index.html')) {
  if (-not (Test-Path 'node_modules')) { pnpm install }
  pnpm build
}

Write-Host ''
Write-Host 'Data Piano en http://localhost:4173  (Ctrl+C para detener)'
Write-Host "Video de la demo: $(Resolve-Path 'exposicion\demo\cancion_demo.mp4')"
Write-Host ''
pnpm preview --port 4173 --strictPort
