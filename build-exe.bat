@echo off
title PurrDesk - Auto Windows EXE Builder
echo ============================================
echo   PurrDesk Automatic Windows .exe Builder
echo ============================================
echo.

echo [1/4] Installing project packages...
call npm install
if errorlevel 1 goto fail

echo [2/4] Building offline app bundle...
set ELECTRON_BUILD=true
call npm run build
if errorlevel 1 goto fail

echo [3/4] Installing Electron packager...
call npm install --no-save electron electron-builder
if errorlevel 1 goto fail

echo [4/4] Creating PurrDesk .exe inside release folder...
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json','utf8'));p.name='purrdesk';p.version='1.0.0';p.main='electron/main.cjs';p.description='PurrDesk offline desktop cat';p.build={appId:'com.purrdesk.app',productName:'PurrDesk',directories:{output:'release'},files:['dist/**/*','electron/**/*','package.json'],win:{target:['nsis','portable']}};fs.writeFileSync('package.json',JSON.stringify(p,null,2));"
call npx electron-builder --win --publish never
if errorlevel 1 goto fail

echo.
echo DONE! Your .exe files are ready in the "release" folder.
explorer release
pause
exit /b 0

:fail
echo.
echo Build failed. Make sure Node.js 20+ is installed and try again.
pause
exit /b 1
