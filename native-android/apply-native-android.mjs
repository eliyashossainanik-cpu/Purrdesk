import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const srcDir = path.join(root, 'native-android');
const kotlinOutDir = path.join(androidDir, 'app', 'src', 'main', 'java', 'com', 'purrdesk', 'app');
const resXmlDir = path.join(androidDir, 'app', 'src', 'main', 'res', 'xml');

if (!fs.existsSync(androidDir)) {
  console.error('android/ folder not found. Run npx cap add android first.');
  process.exit(1);
}

// 1. Replace generated MainActivity.java with Kotlin MainActivity + FocusShield files
fs.mkdirSync(kotlinOutDir, { recursive: true });
fs.mkdirSync(resXmlDir, { recursive: true });

const oldJavaMain = path.join(kotlinOutDir, 'MainActivity.java');
if (fs.existsSync(oldJavaMain)) {
  fs.unlinkSync(oldJavaMain);
}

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
fs.writeFileSync(appGradlePath, appGradle);

// 3. Register AccessibilityService in AndroidManifest.xml
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('FocusShieldAccessibilityService')) {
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
  manifest = manifest.replace('</application>', `${serviceXml}\n    </application>`);
  fs.writeFileSync(manifestPath, manifest);
}

// 4. Add accessible description string in strings.xml
const stringsPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'strings.xml');
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  if (!stringsXml.includes('focus_shield_description')) {
    stringsXml = stringsXml.replace(
      '</resources>',
      `    <string name="focus_shield_description">Blocks distracting apps ONLY while your PurrDesk Focus or Stopwatch timer is running. Never reads screen text or keystrokes.</string>\n</resources>`,
    );
    fs.writeFileSync(stringsPath, stringsXml);
  }
}

// 5. Ensure Kotlin version stays in sync with GitHub Actions run number
console.log('Successfully installed native Kotlin PurrDesk Focus Shield into android/');
