@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ScholarHub - Local App + PostgreSQL + Gmail SMTP
echo.
echo ScholarHub: Local React and API + Supabase or local PostgreSQL
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-windows.ps1" -Mode Local
if errorlevel 1 (
  echo.
  echo Startup failed. Read the message above and SETUP_WINDOWS.md.
  pause
  exit /b 1
)
exit /b 0
