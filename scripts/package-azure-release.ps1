param([string]$OutputDirectory = "")

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
if (-not $OutputDirectory) {
    $OutputDirectory = Join-Path $root ("output/release/scholarhub-" + [DateTime]::UtcNow.ToString("yyyyMMddHHmmss"))
}
$publish = Join-Path $OutputDirectory "publish"
$archive = Join-Path $OutputDirectory "scholarhub-azure.zip"

New-Item -ItemType Directory -Path $publish -Force | Out-Null
Push-Location (Join-Path $root "frontend")
try {
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }
} finally { Pop-Location }

dotnet publish (Join-Path $root "backend/src/ScholarHub.Api/ScholarHub.Api.csproj") --configuration Release --output $publish
if ($LASTEXITCODE -ne 0) { throw "Backend publish failed." }

$webroot = Join-Path $publish "wwwroot"
New-Item -ItemType Directory -Path $webroot -Force | Out-Null
Copy-Item -Path (Join-Path $root "frontend/dist/*") -Destination $webroot -Recurse -Force
if (-not (Test-Path (Join-Path $webroot "index.html"))) { throw "Frontend output is missing index.html." }
$supabaseCa = Join-Path $root ".config/supabase-ca.crt"
if (Test-Path $supabaseCa) {
    Copy-Item -LiteralPath $supabaseCa -Destination (Join-Path $publish "supabase-ca.crt")
}

Compress-Archive -Path (Join-Path $publish "*") -DestinationPath $archive -CompressionLevel Optimal
Write-Output $archive
