@echo off
setlocal
chcp 65001 >nul
title Xem model 3D
cd /d "%~dp0"
set "PY=python"
python -c "" >nul 2>nul
if errorlevel 1 set "PY=py"
%PY% -c "" >nul 2>nul
if errorlevel 1 (
  echo Chua co Python. Tai tai https://www.python.org/downloads/ roi chay lai.
  pause
  exit /b 1
)
%PY% web\models\xem_model.py %*
if errorlevel 1 pause
