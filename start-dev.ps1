# AmbuLane Platform PowerShell Launcher
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  Starting Smart Ambulance Emergency Mobility Platform (AmbuLane)" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/3] Generating Prisma database client..." -ForegroundColor Yellow
npm run db:generate

Write-Host "[2/3] Verifying database schema..." -ForegroundColor Yellow
npm run db:push

Write-Host "[3/3] Starting backend (port 5000) & frontend (port 3000)..." -ForegroundColor Yellow
Write-Host "      Web Client : http://localhost:3000" -ForegroundColor White
Write-Host "      API Server : http://localhost:5000/api" -ForegroundColor White
Write-Host ""
npm run dev
