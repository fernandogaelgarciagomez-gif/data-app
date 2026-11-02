# Abre Docker Desktop en esta laptop. Al cerrarse deja sockets que no puede borrar al volver a abrir, y
# se cae con "El sistema no tiene acceso al archivo" (docs/17-entorno-de-desarrollo.md).
# Este script aparta esas carpetas sin borrarlas; Docker crea unas nuevas. Si sale esa ventana, elige Quit y córrelo.
# Uso: powershell -ExecutionPolicy Bypass -File docker\abrir-docker.ps1

Get-Process | Where-Object { $_.Name -match '^(Docker Desktop|com\.docker\..*)$' } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$apartadas = Join-Path $env:LOCALAPPDATA 'Docker\sockets-viejos'
$sello = Get-Date -Format 'yyyyMMdd-HHmmss'
New-Item -ItemType Directory -Force -Path $apartadas | Out-Null
$carpetas = @{
  'run'                   = Join-Path $env:LOCALAPPDATA 'Docker\run'
  'docker-secrets-engine' = Join-Path $env:LOCALAPPDATA 'docker-secrets-engine'
}
foreach ($nombre in $carpetas.Keys) {
  if (Test-Path -LiteralPath $carpetas[$nombre]) {
    Move-Item -LiteralPath $carpetas[$nombre] -Destination (Join-Path $apartadas "$nombre-$sello")
  }
}

Start-Process -FilePath (Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe')
Write-Output 'Docker Desktop abierto; tarda cerca de un minuto en quedar listo.'
