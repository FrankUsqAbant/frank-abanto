# Conecta a Sofía con OpenRouter (DeepSeek V4 Flash). La llave se escribe oculta y va directo a Cloudflare.
$ErrorActionPreference = 'Stop'
$env:CLOUDFLARE_ACCOUNT_ID = '413140211e3e586eddf279c41f0345d2'
Set-Location $PSScriptRoot

$seguro = Read-Host 'Pega tu llave de OpenRouter (empieza con sk-or-) y pulsa Enter' -AsSecureString
$llave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro)).Trim()
Write-Host "Largo de lo pegado: $($llave.Length) caracteres (empieza con '$($llave.Substring(0, [Math]::Min(6, $llave.Length)))')"

try { $k = Invoke-RestMethod 'https://openrouter.ai/api/v1/key' -Headers @{ Authorization = "Bearer $llave" } }
catch { Write-Host "OpenRouter no acepto la llave ($($_.Exception.Response.StatusCode.value__)). Copiala de nuevo y vuelve a ejecutar." -ForegroundColor Red; exit 1 }
$saldo = if ($null -ne $k.data.limit_remaining) { "limite restante US`$$([math]::Round($k.data.limit_remaining, 2))" } else { 'sin limite propio (usa el saldo de la cuenta)' }
Write-Host "Llave valida · $saldo" -ForegroundColor Green

$llave | npx -y wrangler@4 secret put OPENROUTER_KEY | Out-Null
Write-Host 'Conectado. Sofia ahora piensa con DeepSeek V4 Flash (y Cloudflare queda de respaldo).' -ForegroundColor Green
