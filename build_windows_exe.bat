@echo off
title Build Nexora POS Windows EXE & Setup Installer (v3.6)
echo Installing dependencies and PyInstaller...
pip install -r requirements.txt pyinstaller
echo Building Nexora_Hemopathic_v3.6 (--onedir for fast launch & Inno Setup)...
pyinstaller --noconfirm --onedir --noconsole ^
  --name "Nexora_Hemopathic_v3.6" ^
  --icon "assets\app-icon.ico" ^
  --add-data "frontend;frontend" ^
  --add-data "assets;assets" ^
  --hidden-import "uvicorn.logging" ^
  --hidden-import "uvicorn.loops" ^
  --hidden-import "uvicorn.loops.auto" ^
  --hidden-import "uvicorn.protocols" ^
  --hidden-import "uvicorn.protocols.http" ^
  --hidden-import "uvicorn.protocols.http.auto" ^
  --hidden-import "uvicorn.protocols.websockets" ^
  --hidden-import "uvicorn.protocols.websockets.auto" ^
  --hidden-import "uvicorn.lifespan" ^
  --hidden-import "uvicorn.lifespan.on" ^
  --hidden-import "pymysql" ^
  desktop_launcher.py

if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
  echo Building Windows Setup Installer...
  "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" installer_nexora.iss
  echo Setup Installer ready: dist_installer\Nexora_Hemopathic_v3.6_Setup.exe
) else (
  echo Inno Setup 6 not found locally. App folder built at: dist\Nexora_Hemopathic_v3.6\
)
pause
