# Crea una clave al azar para que las pruebas automáticas (GitHub Actions) puedan conversar con Sofía aunque esté el filtro antibots.
# La guarda en Cloudflare (Worker) y en GitHub (secreto del repo). No se muestra en pantalla.
$ErrorActionPreference = 'Stop'
$env:CLOUDFLARE_ACCOUNT_ID = '413140211e3e586eddf279c41f0345d2'
Set-Location $PSScriptRoot
$bytes = New-Object byte[] 24; [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$clave = [Convert]::ToBase64String($bytes) -replace '[+/=]', ''
$clave | npx -y wrangler@4 secret put CLAVE_PRUEBAS | Out-Null
$clave | gh secret set SOFIA_CLAVE_PRUEBAS -R FrankUsqAbant/frank-abanto
Write-Host 'Listo: clave de pruebas guardada en Cloudflare y en GitHub.' -ForegroundColor Green
