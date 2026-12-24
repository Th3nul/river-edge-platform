param(
    [Parameter(Mandatory)]
    [ValidateSet('check', 'db', 'api', 'web', 'admin', 'mobile', 'smoke', 'verify-api', 'verify-metro')]
    [string]$Action
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$backend = Join-Path $PSScriptRoot 'backend-local.ps1'
$ports = @{ db = 5434; api = 8082; web = 3100; admin = 3101; mobile = 8083 }

function Test-LocalListener([int]$Port) {
    $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    return $Port -in $listeners.Port
}

function Assert-FreePort([string]$Service) {
    if (Test-LocalListener $ports[$Service]) {
        throw "Port $($ports[$Service]) is occupied. Existing service left untouched."
    }
}

function Get-DatabaseHealth {
    $health = docker inspect --format '{{.State.Health.Status}}' river-edge-db
    if ($LASTEXITCODE) { throw 'Check Docker Desktop and the existing river-edge-db container.' }
    return $health
}

function Start-ExistingDatabase {
    $running = docker inspect --format '{{.State.Running}}' river-edge-db
    if ($LASTEXITCODE) { throw 'Existing container unavailable. Start Docker Desktop and check configuration.' }
    if ($running -eq 'false') {
        Assert-FreePort db
        docker start river-edge-db
        if ($LASTEXITCODE) { throw 'Container startup failed.' }
    }
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    do {
        if ((Get-DatabaseHealth) -eq 'healthy') {
            docker exec river-edge-db pg_isready -h 127.0.0.1 -U river_edge_admin -d river_edge
            if ($LASTEXITCODE) { throw 'PostgreSQL is not ready.' }
            return
        }
        Start-Sleep -Seconds 2
    } while ([DateTime]::UtcNow -lt $deadline)
    throw 'PostgreSQL did not become healthy within 90 seconds.'
}

function Test-ApiContract {
    pnpm --filter '@river-edge/api-client' run check:local
    if ($LASTEXITCODE) { throw 'Shared client status check failed.' }
    Add-Type -AssemblyName System.Net.Http
    $handler = [Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $handler.UseProxy = $false
    $http = [Net.Http.HttpClient]::new($handler)
    $http.BaseAddress = [uri]'http://127.0.0.1:8082/'
    $http.Timeout = [TimeSpan]::FromSeconds(5)
    try {
        foreach ($path in 'actuator/health','actuator/health/liveness','actuator/health/readiness','actuator/env','actuator/beans','actuator/configprops','actuator/metrics','api/v1/missing') {
            $response = $http.GetAsync($path).GetAwaiter().GetResult()
            try {
                if ($path -like 'actuator/health*') {
                    if ([int]$response.StatusCode -ne 200) { throw 'Health endpoint failed.' }
                    $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
                    $allowed = if ($path -eq 'actuator/health') { 'status','groups' } else { 'status' }
                    if ($body.status -ne 'UP' -or
                        ($body.PSObject.Properties.Name | Where-Object { $_ -notin $allowed }) -or
                        ($body.groups | Where-Object { $_ -and $_ -notin 'liveness','readiness' })) {
                        throw 'Unexpected health response.'
                    }
                } else {
                    if ([int]$response.StatusCode -ne 404) { throw "Expected 404 for $path." }
                    if ($path -eq 'api/v1/missing') {
                        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
                        $id = $response.Headers.GetValues('X-Request-Id') | Select-Object -First 1
                        if ($response.Content.Headers.ContentType.MediaType -ne 'application/problem+json' -or
                            $body.status -ne 404 -or $body.code -ne 'NOT_FOUND' -or
                            $body.type -ne 'urn:river-edge:problem:NOT_FOUND' -or
                            $body.requestId -ne $id -or $body.instance -ne "urn:uuid:$id" -or
                            !$response.Headers.CacheControl.NoStore) { throw 'Unexpected API problem response.' }
                    }
                }
                Write-Host "$path $([int]$response.StatusCode)"
            } finally { $response.Dispose() }
        }
    } finally { $http.Dispose() }
}

function Invoke-TemporaryService([string]$Service) {
    Assert-FreePort $Service
    $port = $ports[$Service]
    $arguments = @('-NoProfile', '-NonInteractive', '-File', ('"' + $PSCommandPath + '"'), $Service)
    $process = Start-Process -FilePath 'powershell.exe' -ArgumentList $arguments -WorkingDirectory $root -WindowStyle Hidden -PassThru
    try {
        $deadline = [DateTime]::UtcNow.AddSeconds(360)
        do {
            if ($process.HasExited) { throw "$Service exited during startup. Run the service in the foreground to diagnose." }
            if (Test-LocalListener $port) {
                if ($Service -eq 'api') {
                    Test-ApiContract
                } else {
                    $reply = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port/status" -TimeoutSec 20 -MaximumRedirection 0
                    $content = $reply.Content
                    if ($content -is [byte[]]) { $content = [Text.Encoding]::UTF8.GetString($content) }
                    if ($content -ne 'packager-status:running') { throw 'Unexpected Metro response.' }
                    Write-Host 'Metro packager running on loopback.'
                }
                return
            }
            Start-Sleep -Seconds 1
        } while ([DateTime]::UtcNow -lt $deadline)
        throw "$Service startup timed out."
    } finally {
        # Retain the process handle. Never select a process to terminate by name or port.
        if (!$process.HasExited) {
            taskkill.exe /PID $process.Id /T /F | Out-Null
            if ($LASTEXITCODE -and !$process.HasExited) { throw "Unable to stop the temporary $Service process." }
        }
        $process.Dispose()
        for ($i = 0; $i -lt 20 -and (Test-LocalListener $port); $i++) { Start-Sleep -Milliseconds 500 }
        if (Test-LocalListener $port) { throw "Port $port is still occupied. No further processes were stopped." }
        Write-Host "Port $port released."
    }
}

Push-Location $root
try {
    switch ($Action) {
        'check' {
            foreach ($tool in 'node','pnpm','java','docker') {
                if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool not found." }
            }
            foreach ($item in $ports.GetEnumerator()) {
                Write-Host "$($item.Key) $($item.Value) listening=$(Test-LocalListener $item.Value)"
            }
            Write-Host "PostgreSQL health=$(Get-DatabaseHealth)"
        }
        'db' { Start-ExistingDatabase }
        'api' {
            Assert-FreePort api
            $previous = $env:PORT
            try {
                $env:PORT = '8082'
                & $backend run
            } finally { $env:PORT = $previous }
        }
        'smoke' { Test-ApiContract }
        'verify-api' { Invoke-TemporaryService api }
        'verify-metro' { Invoke-TemporaryService mobile }
        default {
            Assert-FreePort $Action
            pnpm --filter $Action run dev
            if ($LASTEXITCODE) { throw "$Action failed with exit code $LASTEXITCODE." }
        }
    }
} finally { Pop-Location }
