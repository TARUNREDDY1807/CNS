# CipherShield AI - Platform Launcher
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "       CipherShield AI - Starting Defense SOC" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan

$backendDir = Join-Path $PSScriptRoot "..\backend"
$frontendDir = Join-Path $PSScriptRoot "..\frontend"

Write-Host "`n[1/2] Launching Backend on http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; .\venv\Scripts\activate; uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

Write-Host "[2/2] Launching Frontend on http://localhost:5173 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendDir'; npm run dev"

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "CipherShield AI is starting up!" -ForegroundColor Green
Write-Host "UI Dashboard: http://localhost:5173" -ForegroundColor White
Write-Host "Swagger Docs: http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "`nDefault Logins:" -ForegroundColor Gray
Write-Host "  Admin:   admin   / Admin@12345" -ForegroundColor Cyan
Write-Host "  Analyst: analyst / Analyst@12345" -ForegroundColor Cyan
Write-Host "  Viewer:  viewer  / Viewer@12345" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Green
