#!/usr/bin/env bash
# Build a standalone local Android APK with its own identity and persistent test key.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
root="$PWD"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export CMAKE_BUILD_PARALLEL_LEVEL="${CMAKE_BUILD_PARALLEL_LEVEL:-2}"
# Gradle may have provisioned the Android toolchain alongside a newer system JVM.
if [[ -z "${JAVA_HOME:-}" ]]; then
  for jdk in "${GRADLE_USER_HOME:-$HOME/.gradle}"/jdks/*-17-*/; do
    if [[ -x "$jdk/bin/javac" ]]; then export JAVA_HOME="$jdk"; break; fi
  done
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
tools="$ANDROID_HOME/build-tools/37.0.0"
keys="${XDG_DATA_HOME:-$HOME/.local/share}/astewrist/android-test"
cache="${XDG_CACHE_HOME:-$HOME/.cache}"
mkdir -p "$cache"
work="$(mktemp -d "$cache/astewrist-apk.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT

[[ -x "$tools/apksigner" && -x node_modules/.bin/expo ]] || {
  echo "Install Android build tools 37.0.0 and run npm install first." >&2
  exit 1
}
# Prefer the installed NDK when this workstation has only a partial r27 install.
ndk=()
if [[ ! -f "$ANDROID_HOME/ndk/27.1.12297006/source.properties" &&
        -f "$ANDROID_HOME/ndk/28.2.13676358/source.properties" ]]; then
  ndk=(-PndkVersion=28.2.13676358)
fi

# Generate Android in an isolated copy. Keep the release identifiers and EAS config intact.
git ls-files --cached --others --exclude-standard -z -- 'package*.json' 'tsconfig*' \
  apps/mobile packages supabase/functions | tar -cf - --null -T - | tar -C "$work" -xf -
for modules in node_modules apps/mobile/node_modules packages/*/node_modules; do
  if [[ -d "$modules" ]]; then cp -a "$modules" "$work/$modules"; fi
done
if [[ -f apps/mobile/.env ]]; then cp apps/mobile/.env "$work/apps/mobile/"; fi
cd "$work/apps/mobile"
export CI=1 NODE_ENV=production EXPO_PUBLIC_STUDY_SYNC="${EXPO_PUBLIC_STUDY_SYNC:-false}"
node <<'NODE'
const fs = require('node:fs');
const config = require('./app.json');
const app = config.expo;
app.name = 'Astewrist Test';
app.android.package = 'com.pabantay.app.local';
app.scheme = 'pabantaylocal';
app.updates = { enabled: false };
delete app.runtimeVersion;
delete app.extra?.eas;
fs.writeFileSync('app.json', JSON.stringify(config, null, 2));
NODE
npx expo prebuild --platform android --no-install
cd android
./gradlew --no-daemon --max-workers=2 --no-parallel "${ndk[@]}" -Pkotlin.compiler.execution.strategy=in-process \
  -Pandroid.enableMinifyInReleaseBuilds=false -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64 \
  -x lint -x test :app:assembleRelease "$@"

# Only the local test key should be able to update this install.
mkdir -p "$keys"
if [[ ! -f "$keys/test.p12" ]]; then
  openssl rand -hex 32 > "$keys/pass"
  keytool -genkeypair -alias astewrist-test -dname "CN=Astewrist Local Test" \
    -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 \
    -keystore "$keys/test.p12" -storepass:file "$keys/pass"
fi
apk="Astewrist-Test-$(node -p "require('../app.json').expo.version").apk"
"$tools/apksigner" sign --ks "$keys/test.p12" --ks-pass "file:$keys/pass" \
  --out "$work/$apk" app/build/outputs/apk/release/app-release.apk
"$tools/apksigner" verify --verbose "$work/$apk"
"$tools/zipalign" -c -P 16 4 "$work/$apk"
mkdir -p "$root/output"
mv "$work/$apk" "$root/output/$apk"
(cd "$root/output" && sha256sum "$apk" > "$apk.sha256")
echo "Test APK saved to $root/output/$apk"
