const fs = require('node:fs/promises');
const path = require('node:path');
const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidColors,
  withFinalizedMod,
} = require('expo/config-plugins');

const PLUGIN_NAME = 'astewrist-vector-adaptive-icons';
const PLUGIN_VERSION = '1.0.0';
const DEFAULT_ICON_BACKGROUND = '#102653';

// Exact A2 Braces watch + asterisk paths (matching logos/astewrist_app_icon.svg and BrandMark.tsx)
// with explicit SVG/VectorDrawable path commands for full AAPT2 & Android 8–17 compatibility.
const STRAPS_PATH =
  'M32,23 L33.2,13 Q33.8,8 38.6,8 H61.4 Q66.2,8 66.8,13 L68,23 Z ' +
  'M32,77 L33.2,87 Q33.8,92 38.6,92 H61.4 Q66.2,92 66.8,87 L68,77 Z';
const CASE_PATH =
  'M36,22 H64 Q77,22 77,35 V38 Q77,45 87,50 Q77,55 77,62 V65 Q77,78 64,78 ' +
  'H36 Q23,78 23,65 V62 Q23,55 13,50 Q23,45 23,38 V35 Q23,22 36,22 Z';
const ASTERISK_PATH =
  'M50,36 V64 M37.88,43 L62.12,57 M37.88,57 L62.12,43';

// Centered at (54, 54) in the 108dp adaptive-icon viewport at scale 0.6125 so the full watch
// (including strap corners, max radius ~27.6dp) stays comfortably within the 66dp (r=33dp) safe zone.
const FOREGROUND_VECTOR_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:translateX="23.375"
        android:translateY="23.375"
        android:scaleX="0.6125"
        android:scaleY="0.6125">
        <path
            android:fillColor="#4195FF"
            android:pathData="${STRAPS_PATH}" />
        <path
            android:fillColor="#102653"
            android:strokeColor="#4195FF"
            android:strokeWidth="7"
            android:strokeLineJoin="round"
            android:pathData="${CASE_PATH}" />
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="${ASTERISK_PATH}" />
    </group>
</vector>
`;

// Monochrome adaptive icon keeps the dial interior transparent so Android 13+ Material You
// themed icons tint the straps, braces bezel, and centered asterisk with clean contrast.
const MONOCHROME_VECTOR_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:translateX="23.375"
        android:translateY="23.375"
        android:scaleX="0.6125"
        android:scaleY="0.6125">
        <path
            android:fillColor="#FFFFFF"
            android:pathData="${STRAPS_PATH}" />
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="7"
            android:strokeLineJoin="round"
            android:pathData="${CASE_PATH}" />
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="${ASTERISK_PATH}" />
    </group>
</vector>
`;

const ADAPTIVE_ICON_XML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/iconBackground" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;

const MIPMAP_DENSITY_DIRS = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
];

const UNUSED_ADAPTIVE_WEBPS = [
  'ic_launcher_foreground.webp',
  'ic_launcher_background.webp',
  'ic_launcher_monochrome.webp',
];

async function writeVectorAdaptiveIcons(platformProjectRoot) {
  const resDir = path.join(platformProjectRoot, 'app', 'src', 'main', 'res');
  const drawableDir = path.join(resDir, 'drawable');
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');

  await Promise.all([
    fs.mkdir(drawableDir, { recursive: true }),
    fs.mkdir(anyDpiDir, { recursive: true }),
  ]);

  await Promise.all([
    fs.writeFile(
      path.join(drawableDir, 'ic_launcher_foreground.xml'),
      FOREGROUND_VECTOR_XML,
      'utf8'
    ),
    fs.writeFile(
      path.join(drawableDir, 'ic_launcher_monochrome.xml'),
      MONOCHROME_VECTOR_XML,
      'utf8'
    ),
    fs.writeFile(path.join(anyDpiDir, 'ic_launcher.xml'), ADAPTIVE_ICON_XML, 'utf8'),
    fs.writeFile(path.join(anyDpiDir, 'ic_launcher_round.xml'), ADAPTIVE_ICON_XML, 'utf8'),
  ]);

  // Remove superseded raster adaptive layers while keeping legacy ic_launcher*.webp for API < 26.
  await Promise.all(
    MIPMAP_DENSITY_DIRS.flatMap((dpiDir) =>
      UNUSED_ADAPTIVE_WEBPS.map((filename) =>
        fs.rm(path.join(resDir, dpiDir, filename), { force: true })
      )
    )
  );
}

const withVectorAdaptiveIcons = (config) => {
  const backgroundColor =
    config.android?.adaptiveIcon?.backgroundColor || DEFAULT_ICON_BACKGROUND;

  config = withAndroidColors(config, (modConfig) => {
    modConfig.modResults = AndroidConfig.Colors.assignColorValue(modConfig.modResults, {
      name: 'iconBackground',
      value: backgroundColor,
    });
    return modConfig;
  });

  // Run in finalized mod so it is guaranteed to execute after Expo's built-in withAndroidIcons.
  return withFinalizedMod(config, [
    'android',
    async (modConfig) => {
      await writeVectorAdaptiveIcons(modConfig.modRequest.platformProjectRoot);
      return modConfig;
    },
  ]);
};

module.exports = createRunOncePlugin(withVectorAdaptiveIcons, PLUGIN_NAME, PLUGIN_VERSION);
module.exports.FOREGROUND_VECTOR_XML = FOREGROUND_VECTOR_XML;
module.exports.MONOCHROME_VECTOR_XML = MONOCHROME_VECTOR_XML;
module.exports.ADAPTIVE_ICON_XML = ADAPTIVE_ICON_XML;
module.exports.writeVectorAdaptiveIcons = writeVectorAdaptiveIcons;
