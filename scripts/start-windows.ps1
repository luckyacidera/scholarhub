# ScholarHub local Windows launcher. Two database modes, one Gmail SMTP configuration.
# Requires Windows PowerShell 5.1+, .NET 10 SDK, Node.js, and either Docker Desktop or PostgreSQL.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('Docker','Local')]
    [string] $Mode
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$frontend = Join-Path $root 'frontend'
$apiProject = Join-Path $root 'backend\src\ScholarHub.Api\ScholarHub.Api.csproj'
$envPath = Join-Path $root '.env'
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Step([string] $message) { Write-Host "`n>> $message" -ForegroundColor Cyan }
function Fail([string] $message) { throw $message }
function Require-Command([string] $name, [string] $url) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { Fail "Missing $name. Install from $url, then restart this terminal." }
}
function Run-Checked([string] $label, [scriptblock] $code) {
    Step $label
    & $code
    if ($LASTEXITCODE -ne 0) { Fail "$label failed (exit code $LASTEXITCODE). Read the error above." }
}
function Read-Settings {
    $values = @{}
    foreach ($line in [System.IO.File]::ReadAllLines($envPath)) {
        $s = $line.Trim()
        if ($s.Length -eq 0 -or $s.StartsWith('#')) { continue }
        $parts = $s -split '=', 2
        if ($parts.Count -ne 2 -or $parts[0].Trim() -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { Fail "Invalid .env entry. Expected KEY=value (never quote or escape an entire line)." }
        $key = $parts[0].Trim()
        $value = $parts[1].Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $values[$key] = $value
    }
    return $values
}
function Set-Setting([string] $key, [string] $value) {
    if ($key -notmatch '^[A-Za-z_][A-Za-z0-9_]*$' -or $value.Contains("`r") -or $value.Contains("`n")) { Fail 'Invalid .env key or value.' }
    $lines = @([System.IO.File]::ReadAllLines($envPath))
    $found = $false
    for ($i=0; $i -lt $lines.Count; $i++) {
        if ($lines[$i] -match "^$([regex]::Escape($key))=") {
            $lines[$i] = "$key=$value"
            $found = $true
        }
    }
    if (-not $found) { $lines += "$key=$value" }
    [System.IO.File]::WriteAllLines($envPath, [string[]]$lines, $utf8)
}
function Secure-Input([string] $prompt) {
    $secure = Read-Host $prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
function Generate-Password {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return -join ($bytes | ForEach-Object { $_.ToString('x2') })
}
function Ensure-Env {
    if (-not (Test-Path -LiteralPath $envPath)) {
        Step 'Creating private local .env'
        [System.IO.File]::WriteAllLines($envPath, @(
            '# PRIVATE LOCAL DEVELOPMENT FILE. DO NOT COMMIT OR SHARE.',
            '# Gmail App Password is stored as plain text here for local development only.',
            '# For production, use a managed secrets service.',
            '# OSAS bootstrap is optional; configure only in Development.'
        ), $utf8)
    }
}
function Ensure-Gmail {
    $settings = Read-Settings
    $address = $settings['Email__Username']
    $password = $settings['Email__Password']
    if ([string]::IsNullOrWhiteSpace($address) -or [string]::IsNullOrWhiteSpace($password) -or $password -match 'REPLACE|YOUR_|APP_PASSWORD|SET_IN_') {
        Step 'First-time Gmail configuration (not your regular Gmail password)'
        Write-Host 'Use a Gmail account with 2-Step Verification and a 16-character Google App Password.'
        Write-Host 'Create it at https://myaccount.google.com/apppasswords when available.'
        Write-Host 'The credentials are saved ONLY to the local .env file. Never share this file.' -ForegroundColor Yellow
        $address = (Read-Host 'Gmail sender address (example: sender@gmail.com)').Trim()
        if ($address -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') { Fail 'A valid email address is required.' }
        $password = Secure-Input 'Google App Password (input hidden)'
    }
    $password = $password -replace '\s', ''
    if ($password -notmatch '^[A-Za-z0-9]{16}$') { Fail 'Google App Password must be 16 letters/digits, without spaces. See SETUP_WINDOWS.md.' }
    Set-Setting 'Email__Enabled' 'true'
    Set-Setting 'Email__Host' 'smtp.gmail.com'
    Set-Setting 'Email__Port' '587'
    Set-Setting 'Email__UseStartTls' 'true'
    Set-Setting 'Email__Sender' $address
    Set-Setting 'Email__Username' $address
    Set-Setting 'Email__Password' $password
    Write-Host 'Gmail SMTP configured (credentials not displayed).' -ForegroundColor Green
}
function Check-Prerequisites {
    Step 'Checking .NET and Node.js'
    Require-Command 'dotnet.exe' 'https://dotnet.microsoft.com/download/dotnet/10.0'
    Require-Command 'node.exe' 'https://nodejs.org/'
    Require-Command 'npm.cmd' 'https://nodejs.org/'
    $sdks = (& dotnet --list-sdks | Out-String)
    if ($LASTEXITCODE -ne 0 -or $sdks -notmatch '(?m)^10\.') { Fail '.NET 10 SDK is required, not just the runtime.' }
    $nodeVersion = (& node --version).Trim().TrimStart('v') -split '-'
    if ([version]($nodeVersion[0]) -lt [version]'22.12.0') { Fail 'Node.js 22.12 or later is required.' }
    if ($Mode -eq 'Docker') {
        Require-Command 'docker.exe' 'https://www.docker.com/products/docker-desktop/'
        & docker compose version | Out-Host
        if ($LASTEXITCODE -ne 0) { Fail 'Docker Compose is missing.' }
        & docker info *> $null
        if ($LASTEXITCODE -ne 0) { Fail 'Docker Desktop is installed but its engine is not running.' }
    }
}
function Find-Psql {
    $found = Get-Command 'psql.exe' -ErrorAction SilentlyContinue
    if ($found) { return $found.Source }
    $programDir = Join-Path $env:ProgramFiles 'PostgreSQL'
    if (Test-Path $programDir) {
        $paths = @(Get-ChildItem -LiteralPath $programDir -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'bin\psql.exe' } | Where-Object { Test-Path $_ })
        if ($paths.Count -gt 0) { return $paths[0] }
    }
    Fail 'PostgreSQL psql.exe not found. Install PostgreSQL for Windows from https://www.postgresql.org/download/windows/ (including command-line tools).'
}
function Configure-DockerDatabase {
    $settings = Read-Settings
    $password = $settings['POSTGRES_PASSWORD']
    if ([string]::IsNullOrWhiteSpace($password) -or $password -match 'REPLACE|YOUR_') {
        $password = Generate-Password
        Set-Setting 'POSTGRES_PASSWORD' $password
    }
    if ($password -notmatch '^[A-Za-z0-9_-]{16,}$') { Fail 'POSTGRES_PASSWORD must contain 16+ letters/digits/underscores/hyphens.' }
    $port = $settings['DOCKER_POSTGRES_PORT']
    if ([string]::IsNullOrWhiteSpace($port)) { $port = '55432'; Set-Setting 'DOCKER_POSTGRES_PORT' $port }
    if ($port -notmatch '^\d{4,5}$' -or [int]$port -gt 65535) { Fail 'Invalid DOCKER_POSTGRES_PORT.' }
    [Environment]::SetEnvironmentVariable('POSTGRES_PASSWORD', $password, 'Process')
    [Environment]::SetEnvironmentVariable('DOCKER_POSTGRES_PORT', $port, 'Process')
    Run-Checked 'Starting PostgreSQL with Docker (no Mailpit)' { & docker compose up -d postgres | Out-Host }
    Step 'Waiting for Docker PostgreSQL'
    $ready = $false
    for ($i=0; $i -lt 45; $i++) {
        & docker compose exec -T postgres pg_isready -U scholarhub -d scholarhub *> $null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
        Start-Sleep -Seconds 2
    }
    if (-not $ready) { Fail 'Database not ready. Run: docker compose logs postgres' }
    return "Host=127.0.0.1;Port=$port;Database=scholarhub;Username=scholarhub;Password=$password"
}
function Configure-LocalDatabase {
    Step 'Checking Windows PostgreSQL'
    $psql = Find-Psql
    $settings = Read-Settings
    $hostName = $settings['LOCAL_DB_HOST']; if ([string]::IsNullOrWhiteSpace($hostName)) { $hostName = '127.0.0.1'; Set-Setting 'LOCAL_DB_HOST' $hostName }
    $port = $settings['LOCAL_DB_PORT']; if ([string]::IsNullOrWhiteSpace($port)) { $port = '5432'; Set-Setting 'LOCAL_DB_PORT' $port }
    $username = $settings['LOCAL_DB_USER']; if ([string]::IsNullOrWhiteSpace($username)) { $username = 'postgres'; Set-Setting 'LOCAL_DB_USER' $username }
    $dbName = $settings['LOCAL_DB_NAME']; if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = 'scholarhub'; Set-Setting 'LOCAL_DB_NAME' $dbName }
    if ($hostName -notin @('127.0.0.1','localhost') -or $port -notmatch '^\d{2,5}$' -or [int]$port -gt 65535 -or
        $username -notmatch '^[A-Za-z_][A-Za-z0-9_]*$' -or $dbName -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
        Fail 'Check LOCAL_DB_HOST/PORT/USER/NAME in .env. Local mode supports localhost and simple PostgreSQL role/database names.'
    }
    $password = $settings['LOCAL_DB_PASSWORD']
    if ([string]::IsNullOrWhiteSpace($password) -or $password -match 'REPLACE|YOUR_') {
        Write-Host "Enter the password for your local PostgreSQL role '$username'. This is NOT a new password." -ForegroundColor Yellow
        $password = Secure-Input 'PostgreSQL password (hidden)'
        if ([string]::IsNullOrWhiteSpace($password)) { Fail 'Database password cannot be empty.' }
        Set-Setting 'LOCAL_DB_PASSWORD' $password
    }
    [Environment]::SetEnvironmentVariable('PGPASSWORD', $password, 'Process')
    try {
        # Connect to the maintenance database, then create the project database if needed.
        $ping = (& $psql -X -w -h $hostName -p $port -U $username -d postgres -t -A -c 'SELECT 1' 2>&1 | Out-String).Trim()
        if ($LASTEXITCODE -ne 0 -or $ping -ne '1') {
            Fail "Cannot connect to PostgreSQL on $hostName`:$port as $username. Verify its Windows service is running and the password in .env is correct."
        }
        $exists = (& $psql -X -w -h $hostName -p $port -U $username -d postgres -t -A -c "SELECT 1 FROM pg_database WHERE datname = '$dbName'" 2>&1 | Out-String).Trim()
        if ($LASTEXITCODE -ne 0) { Fail 'Could not inspect PostgreSQL databases.' }
        if ($exists -ne '1') {
            Step "Creating database $dbName"
            & $psql -X -w -v ON_ERROR_STOP=1 -h $hostName -p $port -U $username -d postgres -c "CREATE DATABASE `"$dbName`"" | Out-Host
            if ($LASTEXITCODE -ne 0) { Fail "Cannot create database. Give role $username CREATEDB permission or create the database manually." }
        }
    } finally {
        [Environment]::SetEnvironmentVariable('PGPASSWORD', $null, 'Process')
    }
    # Quote password as an ADO.NET connection-string value; allow punctuation in local DB credentials.
    $quotedPassword = 'Password="' + $password.Replace('"','""') + '"'
    return "Host=$hostName;Port=$port;Database=$dbName;Username=$username;$quotedPassword"
}
function Configure-SupabaseDatabase {
    Step 'Using Supabase PostgreSQL (React and API run locally)'
    $settings = Read-Settings
    if (-not [string]::IsNullOrWhiteSpace($settings['ConnectionStrings__Postgres'])) { return $settings['ConnectionStrings__Postgres'] }
    foreach ($key in @('SUPABASE_DB_HOST','SUPABASE_DB_USER','SUPABASE_DB_PASSWORD')) {
        if ([string]::IsNullOrWhiteSpace($settings[$key]) -or $settings[$key] -match 'REPLACE|YOUR_') {
            Fail "Set $key in .env using Supabase Connect -> Session pooler. See SETUP_WINDOWS.md."
        }
    }
    # Runtime and EF tools resolve the same private .env; no password is printed.
    return ''
}
function Set-AppEnvironment([string] $connection) {
    $settings = Read-Settings
    [Environment]::SetEnvironmentVariable('ASPNETCORE_ENVIRONMENT', 'Development', 'Process')
    [Environment]::SetEnvironmentVariable('ASPNETCORE_URLS', 'http://localhost:5050', 'Process')
    [Environment]::SetEnvironmentVariable('Site__PublicUrl', 'http://localhost:5173', 'Process')
    if (-not [string]::IsNullOrWhiteSpace($connection)) { [Environment]::SetEnvironmentVariable('ConnectionStrings__Postgres', $connection, 'Process') }
    foreach ($key in @('Email__Enabled','Email__Host','Email__Port','Email__UseStartTls','Email__Sender','Email__Username','Email__Password','Bootstrap__OsasEmail','Bootstrap__OsasPassword','Bootstrap__AdminEmail','Bootstrap__AdminPassword')) {
        if ($settings.ContainsKey($key) -and -not [string]::IsNullOrWhiteSpace($settings[$key])) {
            [Environment]::SetEnvironmentVariable($key, $settings[$key], 'Process')
        }
    }
}
# A new database may be initialized once with an initial migration.
# After that, existing migrations are applied on every launch; never scaffold
# a new migration on startup just because the C# model changed.
function Get-DatabaseSchemaState {
    $settings = Read-Settings
    if ($settings['DATABASE_PROVIDER'] -eq 'Supabase' -and $Mode -ne 'Docker') {
        $output = @(& dotnet run --no-build --no-restore --no-launch-profile --project $apiProject -- --check-database-schema=true)
        if ($LASTEXITCODE -ne 0) { Fail 'Cannot connect to Supabase. Check the session pooler settings and database password in .env.' }
        $stateLine = $output | Where-Object { $_ -match '^SCHEMA_STATE=(empty|legacy|migrations)$' } | Select-Object -Last 1
        if (-not $stateLine) { Fail 'Could not inspect the Supabase application schema.' }
        return ($stateLine -replace '^SCHEMA_STATE=', '')
    }
    $sql = "SELECT CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='__EFMigrationsHistory') THEN 'migrations' WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE') THEN 'legacy' ELSE 'empty' END"
    $result = ''
    if ($Mode -eq 'Docker') {
        $result = (& docker compose exec -T postgres psql -X -w -U scholarhub -d scholarhub -t -A -c $sql 2>&1 | Out-String).Trim()
    } else {
        $settings = Read-Settings
        $psql = Find-Psql
        [Environment]::SetEnvironmentVariable('PGPASSWORD', $settings['LOCAL_DB_PASSWORD'], 'Process')
        try {
            $result = (& $psql -X -w -h $settings['LOCAL_DB_HOST'] -p $settings['LOCAL_DB_PORT'] -U $settings['LOCAL_DB_USER'] -d $settings['LOCAL_DB_NAME'] -t -A -c $sql 2>&1 | Out-String).Trim()
        } finally {
            [Environment]::SetEnvironmentVariable('PGPASSWORD', $null, 'Process')
        }
    }
    if ($LASTEXITCODE -ne 0 -or $result -notin @('empty','legacy','migrations')) {
        Fail 'Could not inspect the PostgreSQL schema. Check database connectivity and permissions.'
    }
    return $result
}
function Initialize-And-Update-Migrations {
    Step 'Checking EF Core migration state'
    $migrationDir = Join-Path $root 'backend\src\ScholarHub.Infrastructure\Migrations'
    $files = if (Test-Path $migrationDir) {
        @(Get-ChildItem -LiteralPath $migrationDir -Filter '*.cs' -File | Where-Object { $_.Name -match '^\d+_.+\.cs$' })
    } else { @() }
    $hasMigrations = $files.Count -gt 0
    $state = Get-DatabaseSchemaState
    if ($state -eq 'legacy') {
        Fail 'This database has tables but no EF migration history (possibly from EnsureCreated). No automatic upgrade is safe. Back it up first. For development use a NEW EMPTY database and rerun. Do not delete a database with student records.'
    }
    if ($state -eq 'migrations' -and -not $hasMigrations) {
        Fail 'The database has EF migration history but this source contains no migrations. Restore the matching migration files before continuing.'
    }
    # Downloaded ZIPs can mark this trusted project manifest as blocked on Windows.
    Unblock-File -LiteralPath (Join-Path $root '.config\dotnet-tools.json')
    Run-Checked 'Restoring pinned EF Core 10 CLI' { & dotnet tool restore }
    if (-not $hasMigrations) {
        if ($state -ne 'empty') { Fail 'Initial migration can only be created against an empty development database.' }
        Step 'First setup: generating InitialCreate migration in source'
        Write-Host 'This is an initial development migration. Review and commit the generated files after generation.' -ForegroundColor Yellow
        Run-Checked 'Scaffolding InitialCreate (once only)' {
            & dotnet ef migrations add InitialCreate --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext --output-dir Migrations
        }
    }
    Run-Checked 'Checking EF model against migrations' {
        & dotnet ef migrations has-pending-model-changes --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext
    }
    Run-Checked 'Applying pending EF Core migrations to PostgreSQL' {
        & dotnet ef database update --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext
    }
}

function Wait-ForUrl([string] $url, [string] $name) {
    for ($i=0; $i -lt 45; $i++) {
        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 400) {
                Write-Host "$name started at $url" -ForegroundColor Green
                return $true
            }
        } catch { }
        Start-Sleep -Seconds 2
    }
    Write-Warning "$name did not respond. Check its console window for details."
    return $false
}
function Assert-Ports {
    Step 'Freeing ports used by previous ScholarHub servers'
    $apiBin = (Join-Path $root 'backend\src\ScholarHub.Api\bin') + '\'
    $vitePattern = [regex]::Escape((Join-Path $frontend 'node_modules')) + '[\\/].*vite[\\/]bin[\\/]vite\.(js|mjs)'
    # Inspect every owner first so an unrelated app prevents any partial shutdown.
    $servers = @{}
    foreach ($port in @(5050,5173)) {
        $owners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
            Select-Object -ExpandProperty OwningProcess -Unique)
        foreach ($ownerId in $owners) {
            $server = Get-CimInstance Win32_Process -Filter "ProcessId = $ownerId" -ErrorAction SilentlyContinue
            $isApi = $server -and $server.Name -eq 'ScholarHub.Api.exe' -and
                $server.ExecutablePath -and $server.ExecutablePath.StartsWith($apiBin, [StringComparison]::OrdinalIgnoreCase)
            $isVite = $server -and $server.Name -eq 'node.exe' -and $server.CommandLine -match $vitePattern
            if (-not ($isApi -or $isVite)) {
                Fail "Port $port is used by another application (PID $ownerId). Close that application manually; the launcher only stops this project's ScholarHub servers."
            }
            $servers[$ownerId] = $server
        }
    }
    foreach ($ownerId in $servers.Keys) {
        # Recheck identity immediately before stopping in case the original process exited.
        $current = Get-CimInstance Win32_Process -Filter "ProcessId = $ownerId" -ErrorAction SilentlyContinue
        if (-not $current) { continue }
        $previous = $servers[$ownerId]
        if ($current.CreationDate -ne $previous.CreationDate -or $current.ExecutablePath -ne $previous.ExecutablePath -or $current.CommandLine -ne $previous.CommandLine) {
            Fail "Process on a ScholarHub port changed while checking it. Run the launcher again."
        }
        try { Stop-Process -Id $ownerId -ErrorAction Stop }
        catch { Fail "Could not stop the previous ScholarHub server (PID $ownerId). Close its terminal and retry." }
        Write-Host "Stopped previous ScholarHub server (PID $ownerId)."
    }
    for ($attempt=0; $attempt -lt 20; $attempt++) {
        $busy = @(Get-NetTCPConnection -LocalPort @(5050,5173) -State Listen -ErrorAction SilentlyContinue)
        if ($busy.Count -eq 0) { return }
        Start-Sleep -Milliseconds 150
    }
    Fail 'Ports 5050 or 5173 are still busy. Close the previous app terminals and retry.'
}
try {
    Set-Location -LiteralPath $root
    Check-Prerequisites
    Ensure-Env
    Ensure-Gmail
    Assert-Ports
    if ($Mode -eq 'Docker') { $connection = Configure-DockerDatabase }
    elseif ((Read-Settings)['DATABASE_PROVIDER'] -eq 'Supabase') { $connection = Configure-SupabaseDatabase }
    else { $connection = Configure-LocalDatabase }
    Set-AppEnvironment $connection
    Run-Checked 'Restoring .NET API packages' { & dotnet restore $apiProject }
    Run-Checked 'Building .NET API' { & dotnet build $apiProject --no-restore }
    Initialize-And-Update-Migrations
    # Reconcile dependencies on every launch, including after package versions change.
    Run-Checked 'Installing frontend dependencies (updating lockfile if needed)' { Push-Location $frontend; try { & npm.cmd install --no-audit --no-fund } finally { Pop-Location } }
    Step 'Starting API and frontend in separate windows'
    Start-Process -FilePath 'cmd.exe' -ArgumentList @('/k','title ScholarHub API & dotnet run --no-build --no-restore --project backend\src\ScholarHub.Api\ScholarHub.Api.csproj --urls http://localhost:5050') -WorkingDirectory $root | Out-Null
    if (-not (Wait-ForUrl 'http://localhost:5050/health' 'API')) { Fail 'The API did not start.' }
    Start-Process -FilePath 'cmd.exe' -ArgumentList @('/k','title ScholarHub React & npm run dev -- --host localhost --port 5173 --strictPort') -WorkingDirectory $frontend | Out-Null
    $frontendReady = Wait-ForUrl 'http://localhost:5173/' 'Frontend'
    if (-not $frontendReady) { Fail 'The frontend did not start.' }
    Write-Host "`nScholarHub: http://localhost:5173" -ForegroundColor Green
    Write-Host 'Gmail SMTP: enabled for actual verification emails. Check the recipient inbox.'
    Write-Host 'API: http://localhost:5050/health'
    Write-Host 'Close both app console windows to stop them.'
    if ($Mode -eq 'Docker') { Write-Host 'Optional: STOP_DATABASE.bat stops the Docker PostgreSQL container without deleting data.' }
    elseif ((Read-Settings)['DATABASE_PROVIDER'] -eq 'Supabase') { Write-Host 'Database: Supabase PostgreSQL. No local PostgreSQL service is needed.' }
    else { Write-Host 'Local PostgreSQL continues running as a Windows service.' }
    if ($frontendReady) { Start-Process 'http://localhost:5173' | Out-Null }
} catch {
    Write-Host "`nSETUP ERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
