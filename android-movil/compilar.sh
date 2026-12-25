#!/usr/bin/env bash
# Genera build/sst-movil.apk con las herramientas del SDK, sin Gradle ni dependencias. En Windows: Git Bash.
# Requiere ANDROID_HOME (platforms/android-36 y build-tools/36.0.0) y JAVA_HOME (JDK 17).
set -euo pipefail
cd "$(dirname "$0")"
T="$ANDROID_HOME/build-tools/36.0.0"; J="$ANDROID_HOME/platforms/android-36/android.jar"; K="${FIRMA:-$HOME/.android/debug.keystore}"
export PATH="$JAVA_HOME/bin:$PATH"
rm -rf build && mkdir -p build/clases build/dex
"$T/aapt2" compile --dir res -o build/res.zip
"$T/aapt2" link -o build/base.apk -I "$J" --manifest AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 36 --version-code 1 --version-name 1.0 build/res.zip
javac -encoding UTF-8 --release 17 -classpath "$J" -d build/clases java/solutions/andesnova/sstmovil/MainActivity.java
java -cp "$T/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$J" --output build/dex $(find build/clases -name '*.class')
(cd build/dex && jar uf ../base.apk classes.dex)
"$T/zipalign" -f 4 build/base.apk build/alineado.apk
java -jar "$T/lib/apksigner.jar" sign --ks "$K" --ks-pass "pass:${CLAVE_FIRMA:-android}" --out build/sst-movil.apk build/alineado.apk
java -jar "$T/lib/apksigner.jar" verify --print-certs build/sst-movil.apk | head -2
ls -l build/sst-movil.apk
