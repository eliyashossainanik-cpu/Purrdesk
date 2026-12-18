# PurrDesk — Auto-Build `.exe` & `.apk` Guide (Zero Hassle!)

PurrDesk runs **100% offline** with zero server, zero internet, and zero API keys.

## Option 1: Easiest — Auto-Build in the Cloud (GitHub Actions)
No Android Studio, no build tools, no command line needed on your computer!

1. Click the **GitHub** export button in AI Studio to push this project to your GitHub repo.
2. Open your repo on GitHub and click the **Actions** tab.
3. Wait a few minutes (or click **Build PurrDesk Installers (EXE & APK)** → **Run workflow**).
4. Scroll to **Artifacts** and download:
   - **`PurrDesk-Windows-EXE`** → Your ready-to-install Windows `.exe`!
   - **`PurrDesk-Android-APK`** → Your ready-to-install Android `.apk`!

## Option 2: Double-Click on Windows (`.exe`)
If you download the ZIP and have Node.js installed on Windows:
- Just **double-click `build-exe.bat`**. It automatically builds and opens the `release/` folder with your `PurrDesk.exe` installer and portable `.exe`.

## Option 3: Instant Offline Install (No Export Needed)
- **Windows / macOS:** Chrome or Edge → **Install PurrDesk**.
- **Android:** Chrome → **Add to Home screen / Install app**.
- **iPhone / iPad:** Safari → **Share → Add to Home Screen**.
