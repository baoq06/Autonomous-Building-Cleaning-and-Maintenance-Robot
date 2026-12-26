@echo off
setlocal
title Robot ve sinh va bao tri toa nha
cd /d "%~dp0"
set "URL=http://localhost:8000/bitexco/"
set "API=http://127.0.0.1:8000/api/building"
set "PY=.venv\Scripts\python.exe"

rem Server dang chay san thi chi can mo trinh duyet
curl -s -f -o nul --max-time 2 %API%
if not errorlevel 1 (
  echo Web dang chay san, mo trinh duyet...
  start "" "%URL%"
  exit /b 0
)

rem Lenh python co the la loi tat Microsoft Store, khi do dung py
set "SYSPY=python"
python -c "" >nul 2>nul
if errorlevel 1 set "SYSPY=py"

rem Lan dau chay tren may moi: tao moi truong va cai thu vien
if not exist "%PY%" (
  echo Dang tao moi truong Python...
  %SYSPY% -m venv .venv
  if errorlevel 1 goto loi
)
"%PY%" -c "import fastapi, uvicorn" >nul 2>nul
if errorlevel 1 (
  echo Dang cai thu vien, can co mang...
  "%PY%" -m pip install -r requirements.txt
  if errorlevel 1 goto loi
)

rem Cho server san sang roi moi mo trinh duyet
start "" /b powershell -NoProfile -Command "for($i=0;$i -lt 60;$i++){try{$null=Invoke-WebRequest '%API%' -UseBasicParsing -TimeoutSec 2;Start-Process '%URL%';break}catch{Start-Sleep -Milliseconds 500}}"

echo.
echo   Web: %URL%
echo   Muon tat web: dong cua so nay hoac nhan Ctrl + C
echo.
"%PY%" server.py
if errorlevel 1 goto loi
exit /b 0

:loi
echo.
echo Co loi, web chua chay duoc. Xem thong bao o tren.
pause
exit /b 1
