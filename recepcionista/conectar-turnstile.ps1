# Guarda la "clave secreta" del filtro antibots (Turnstile) en Cloudflare, oculta. La "clave del sitio" (pública) se la pasas a Claude.
$ErrorActionPreference = 'Stop'
$env:CLOUDFLARE_ACCOUNT_ID = '413140211e3e586eddf279c41f0345d2'
Set-Location $PSScriptRoot
$seguro = Read-Host 'Pega la CLAVE SECRETA de Turnstile (empieza con 0x) y pulsa Enter' -AsSecureString
$clave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro)).Trim()
Write-Host "Largo de lo pegado: $($clave.Length) caracteres (empieza con '$($clave.Substring(0, [Math]::Min(3, $clave.Length)))')"
# prueba: un token falso debe ser rechazado con el error 'invalid-input-response' (si la clave estuviera mal, el error seria 'invalid-input-secret')
$r = Invoke-RestMethod 'https://challenges.cloudflare.com/turnstile/v0/siteverify' -Method Post -Body @{ secret = $clave; response = 'token-de-prueba' }
if ($r.'error-codes' -contains 'invalid-input-secret') { Write-Host 'Cloudflare dice que esa clave secreta no es valida. Copiala de nuevo.' -ForegroundColor Red; exit 1 }
Write-Host 'Clave secreta valida.' -ForegroundColor Green
$clave | npx -y wrangler@4 secret put TURNSTILE_SECRET | Out-Null
Write-Host 'Conectado. Sofia ya exige el filtro antibots.' -ForegroundColor Green
