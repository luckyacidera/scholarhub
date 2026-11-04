# Generate a new EF Core migration after changing backend entities or DbContext.
# Does NOT run database update, preserving an opportunity to review the SQL.
[CmdletBinding()]
param([string] $Name)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ([string]::IsNullOrWhiteSpace($Name)) { $Name = (Read-Host 'Migration name (example: AddStudentSettings)').Trim() }
if ($Name -notmatch '^[A-Za-z][A-Za-z0-9_]{1,79}$') {
    throw 'Migration name must start with a letter and contain 2-80 letters, numbers or underscores.'
}
if (-not (Get-Command 'dotnet.exe' -ErrorAction SilentlyContinue)) {
    throw 'Install .NET 10 SDK and restart this terminal.'
}
Set-Location -LiteralPath $root
# Design-time factory needs a connection string, but migrations add does NOT connect.
# Never read or display Gmail secrets or a live database password for scaffolding.
[Environment]::SetEnvironmentVariable('ConnectionStrings__Postgres',
    'Host=127.0.0.1;Port=5432;Database=scholarhub_design_only;Username=design_only;Password=unused', 'Process')
& dotnet tool restore
if ($LASTEXITCODE -ne 0) { throw 'Could not restore dotnet-ef CLI.' }
& dotnet ef migrations add $Name --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext --output-dir Migrations
if ($LASTEXITCODE -ne 0) { throw 'Migration generation failed. No database changes were attempted.' }
Write-Host "`nMigration generated. REVIEW the generated migration code and SQL before running a normal launcher to apply it." -ForegroundColor Green
