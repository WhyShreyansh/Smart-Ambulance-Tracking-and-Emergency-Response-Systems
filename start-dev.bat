@echo off
echo ================================================================
echo  Starting Smart Ambulance Emergency Mobility Platform (AmbuLane)
echo ================================================================
echo.
echo 1. Checking database setup...
call npm run db:generate
call npm run db:push
echo.
echo 2. Launching API Server (Port 5000) and Web App (Port 3000)...
call npm run dev
pause
