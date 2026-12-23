param(
    [ValidateSet("run", "verify")]
    [string]$Action = "run"
)

$ErrorActionPreference = "Stop"

$root = Split-Path $PSScriptRoot -Parent
$api = Join-Path $root "apps\api"
$secretDir = Join-Path $env:LOCALAPPDATA "RiverEdge\credentials"

$health = docker inspect --format '{{.State.Health.Status}}' river-edge-db

if ($LASTEXITCODE -ne 0 -or $health -ne "healthy") {
    throw "PostgreSQL is unavailable."
}

$app = Import-Clixml (Join-Path $secretDir "river_edge_app.xml")
$migrator = Import-Clixml (Join-Path $secretDir "river_edge_migrator.xml")

if ($app.UserName -ne "river_edge_app" -or
    $migrator.UserName -ne "river_edge_migrator") {
    throw "Database credential identity mismatch."
}

$previousApp = $env:RIVER_EDGE_DB_PASSWORD
$previousMigrator = $env:RIVER_EDGE_MIGRATOR_PASSWORD

Push-Location $api

try {
    $env:RIVER_EDGE_DB_PASSWORD = $app.GetNetworkCredential().Password
    $env:RIVER_EDGE_MIGRATOR_PASSWORD = $migrator.GetNetworkCredential().Password

    Write-Host "Database credentials loaded." -ForegroundColor Green

    if ($Action -eq "verify") {
        .\mvnw.cmd clean verify `
            "-Dspring.profiles.active=local" `
            "-Dstyle.color=never"
    }
    else {
        .\mvnw.cmd spring-boot:run `
            "-Dspring-boot.run.profiles=local"
    }

    if ($LASTEXITCODE -ne 0) {
        throw "Backend operation failed."
    }
}
finally {
    $env:RIVER_EDGE_DB_PASSWORD = $previousApp
    $env:RIVER_EDGE_MIGRATOR_PASSWORD = $previousMigrator

    Pop-Location

    Write-Host "Temporary credentials restored."
}
