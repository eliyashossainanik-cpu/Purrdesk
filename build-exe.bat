@echo off
title PurrDesk - Auto Windows EXE Builder
echo ============================================
echo   PurrDesk Automatic Windows .exe Builder
echo ============================================
echo.

echo [1/4] Installing project packages...
call npm install --legacy-peer-deps
if errorlevel 1 goto fail

echo [2/4] Building offline app bundle...
set ELECTRON_BUILD=true
call npm run build
if errorlevel 1 goto fail

echo [3/4] Installing Electron packager...
call npm install --save-dev --legacy-peer-deps electron electron-builder
if errorlevel 1 goto fail

echo [4/4] Creating PurrDesk .exe inside release folder...
set CSC_IDENTITY_AUTO_DISCOVERY=false
node -e "const fs=require('fs');const p=JSON.parse(fs.readFileSync('package.json','utf8'));p.name='purrdesk';p.version='1.0.0';p.main='electron/main.cjs';p.author='Eliyas Hossain Anik';p.description='PurrDesk offline desktop cat, focus timer, and app blocker';p.dependencies={};p.build={appId:'com.purrdesk.app',productName:'PurrDesk',directories:{output:'release'},files:['dist/**/*','electron/**/*','resources/icon.ico','package.json'],forceCodeSigning:false,win:{icon:'resources/icon.ico',target:[{target:'nsis',arch:['x64']},{target:'portable',arch:['x64']}]},nsis:{oneClick:true,allowToChangeInstallationDirectory:false,installerIcon:'resources/icon.ico',uninstallerIcon:'resources/icon.ico',installerHeaderIcon:'resources/icon.ico'}};fs.writeFileSync('package.json',JSON.stringify(p,null,2));"
call npx electron-builder --win --publish never
if errorlevel 1 goto fail

echo.
echo DONE! Your .exe files are ready in the "release" folder.
explorer release
pause
exit /b 0

:fail
echo.
echo Build failed. Make sure Node.js 22+ is installed and try again.
pause
exit /b 1
