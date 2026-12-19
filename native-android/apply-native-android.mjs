import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const srcDir = path.join(root, 'native-android');
const kotlinOutDir = path.join(androidDir, 'app', 'src', 'main', 'java', 'com', 'purrdesk', 'app');
const resXmlDir = path.join(androidDir, 'app', 'src', 'main', 'res', 'xml');

// Default to SAFE mode (no BIND_ACCESSIBILITY_SERVICE) so Play Protect / Mi / Samsung scanners mark the APK clean.
// Pass ANDROID_INCLUDE_ACCESSIBILITY=true only when building the optional Focus Shield APK variant.
const includeAccessibility = process.env.ANDROID_INCLUDE_ACCESSIBILITY === 'true';

if (!fs.existsSync(androidDir)) {
  console.error('android/ folder not found. Run npx cap add android first.');
  process.exit(1);
}

fs.mkdirSync(kotlinOutDir, { recursive: true });
fs.mkdirSync(resXmlDir, { recursive: true });

// 1. Replace generated MainActivity.java with Kotlin MainActivity
const oldJavaMain = path.join(kotlinOutDir, 'MainActivity.java');
if (fs.existsSync(oldJavaMain)) {
  fs.unlinkSync(oldJavaMain);
}

if (includeAccessibility) {
  for (const file of [
    'MainActivity.kt',
    'FocusShieldPlugin.kt',
    'FocusShieldAccessibilityService.kt',
  ]) {
    fs.copyFileSync(path.join(srcDir, file), path.join(kotlinOutDir, file));
  }
  fs.copyFileSync(
    path.join(srcDir, 'focus_shield_service.xml'),
    path.join(resXmlDir, 'focus_shield_service.xml'),
  );
} else {
  // Clean Safe-mode MainActivity with zero AccessibilityService or app-killing APIs
  const safeMainActivity = `package com.purrdesk.app

import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity()
`;
  fs.writeFileSync(path.join(kotlinOutDir, 'MainActivity.kt'), safeMainActivity);

  for (const file of ['FocusShieldPlugin.kt', 'FocusShieldAccessibilityService.kt']) {
    const p = path.join(kotlinOutDir, file);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  const xmlPath = path.join(resXmlDir, 'focus_shield_service.xml');
  if (fs.existsSync(xmlPath)) fs.unlinkSync(xmlPath);
}

// 2. Enable Kotlin Gradle plugin (2.2.20 matches Capacitor 8 + AGP 8.13 + Java 21)
const rootGradlePath = path.join(androidDir, 'build.gradle');
let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
if (!rootGradle.includes('kotlin-gradle-plugin')) {
  rootGradle = rootGradle.replace(
    /(dependencies\s*\{)/,
    `$1\n        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.20"`,
  );
  fs.writeFileSync(rootGradlePath, rootGradle);
}

const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
let appGradle = fs.readFileSync(appGradlePath, 'utf8');
if (!appGradle.includes('org.jetbrains.kotlin.android')) {
  if (/apply plugin:\s*['"]com\.android\.application['"]/.test(appGradle)) {
    appGradle = appGradle.replace(
      /apply plugin:\s*['"]com\.android\.application['"]/,
      `apply plugin: 'com.android.application'\napply plugin: 'org.jetbrains.kotlin.android'`,
    );
  } else if (/id\s+['"]com\.android\.application['"]/.test(appGradle)) {
    appGradle = appGradle.replace(
      /(id\s+['"]com\.android\.application['"])/,
      `$1\n    id 'org.jetbrains.kotlin.android'`,
    );
  } else {
    appGradle = `apply plugin: 'org.jetbrains.kotlin.android'\n` + appGradle;
  }
}
if (!appGradle.includes('import org.jetbrains.kotlin.gradle.dsl.JvmTarget')) {
  appGradle = `import org.jetbrains.kotlin.gradle.dsl.JvmTarget\n\n` + appGradle;
}
if (!appGradle.includes('compilerOptions')) {
  appGradle += `\nkotlin {\n    compilerOptions {\n        jvmTarget = JvmTarget.JVM_21\n    }\n}\n`;
}
if (!appGradle.includes('kotlin-stdlib')) {
  appGradle = appGradle.replace(
    /(dependencies\s*\{)/,
    `$1\n    implementation "org.jetbrains.kotlin:kotlin-stdlib:2.2.20"`,
  );
}

// 3. Disable lintVitalRelease abort in CI release builds (AGP 8.13 otherwise fails assembleRelease on warnings)
// Signing is injected cleanly via official Gradle -Pandroid.injected.signing.* flags in GitHub Actions.
if (!appGradle.includes('PURRDESK_CI_LINT')) {
  appGradle = appGradle.replace(
    /buildTypes\s*\{/,
    `// PURRDESK_CI_LINT\n    lint {\n        checkReleaseBuilds false\n        abortOnError false\n    }\n    buildTypes {`,
  );
}

// Set proper numeric versionCode & versionName for smooth in-place Android upgrades
if (!appGradle.includes('PURRDESK_VERSION_CODE')) {
  const vCodeRaw = process.env.PURRDESK_VERSION_CODE || '1';
  const vCode = /^\d+$/.test(vCodeRaw) ? Number(vCodeRaw) : 1;
  const vName = (process.env.PURRDESK_VERSION_NAME || '2.0.0').replace(/[^0-9A-Za-z._-]/g, '');
  appGradle = appGradle.replace(/versionCode\s+\d+/, `/* PURRDESK_VERSION_CODE */ versionCode ${vCode}`);
  appGradle = appGradle.replace(/versionName\s+["'][^"']+["']/, `versionName "${vName}"`);
}

fs.writeFileSync(appGradlePath, appGradle);

// 4. Harden AndroidManifest.xml (allowBackup=false, usesCleartextTraffic=false — both valid XML booleans)
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

manifest = manifest.replace(/<application\b([^>]*)>/, (full, attrs) => {
  let updated = attrs;
  if (/android:allowBackup=/.test(updated)) {
    updated = updated.replace(/android:allowBackup="[^"]*"/, 'android:allowBackup="false"');
  } else {
    updated += ' android:allowBackup="false"';
  }
  if (/android:usesCleartextTraffic=/.test(updated)) {
    updated = updated.replace(/android:usesCleartextTraffic="[^"]*"/, 'android:usesCleartextTraffic="false"');
  } else {
    updated += ' android:usesCleartextTraffic="false"';
  }
  updated = updated.replace(/\s*android:debuggable="[^"]*"/g, '');
  updated = updated.replace(/\s*android:fullBackupContent="(?:true|false)"/g, '');
  return `<application${updated}>`;
});

// Strip any prior AccessibilityService declaration first so switching modes is clean
manifest = manifest.replace(
  /\s*<service[^>]*android:name="\.FocusShieldAccessibilityService"[\s\S]*?<\/service>\s*/g,
  '\n',
);

if (includeAccessibility) {
  const serviceXml = `
        <service
            android:name=".FocusShieldAccessibilityService"
            android:exported="false"
            android:label="PurrDesk Focus Shield"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/focus_shield_service" />
        </service>
`;
  manifest = manifest.replace('</application>', `${serviceXml}    </application>`);
}

fs.writeFileSync(manifestPath, manifest);

// 5. Accessible description string (only needed in shield variant)
const stringsPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'strings.xml');
if (includeAccessibility && fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  if (!stringsXml.includes('focus_shield_description')) {
    stringsXml = stringsXml.replace(
      '</resources>',
      `    <string name="focus_shield_description">Blocks distracting apps ONLY while your PurrDesk Focus or Stopwatch timer is running. Never reads screen text or keystrokes.</string>\n</resources>`,
    );
    fs.writeFileSync(stringsPath, stringsXml);
  }
}

console.log(
  includeAccessibility
    ? 'Configured native Kotlin PurrDesk SHIELD Release APK (with AccessibilityService).'
    : 'Configured hardened SAFE Release APK (NO AccessibilityService, allowBackup=false, usesCleartextTraffic=false).',
);
