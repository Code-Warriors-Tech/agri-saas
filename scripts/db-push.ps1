# Run Prisma db push against Neon (uses DIRECT_URL from .env via prisma.config.ts)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

if (-not (Test-Path ".env")) {
  Write-Host "Missing .env — copy .env.example and add DATABASE_URL + DIRECT_URL from Neon Console." -ForegroundColor Red
  exit 1
}

Write-Host "Pinging Neon (direct host) on port 5432..."
$directLine = Get-Content ".env" | Where-Object { $_ -match '^DIRECT_URL=' } | Select-Object -First 1
if ($directLine -match '@([^/]+)/') {
  $hostName = $Matches[1]
  $tcp = Test-NetConnection -ComputerName $hostName -Port 5432 -WarningAction SilentlyContinue
  if (-not $tcp.TcpTestSucceeded) {
    Write-Host "TCP to $hostName`:5432 failed. Check VPN/firewall or wake the DB in Neon Console." -ForegroundColor Yellow
  }
}

Write-Host "Running prisma db push (via DIRECT_URL)..."
npx prisma db push
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "If you see P1001 or ECONNRESET:" -ForegroundColor Yellow
  Write-Host "  1. Disconnect VPN (e.g. ProtonVPN) and retry"
  Write-Host "  2. Open Neon Console and wake the project (run any query)"
  Write-Host "  3. Confirm DIRECT_URL matches Neon -> Connection details -> Direct"
  Write-Host "  4. Schema is already synced on deploy: npm run db:push:remote"
  exit $LASTEXITCODE
}

Write-Host "Done." -ForegroundColor Green
