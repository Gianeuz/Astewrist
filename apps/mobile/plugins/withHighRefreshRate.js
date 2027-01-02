const {
  AndroidConfig,
  CodeGenerator,
  createRunOncePlugin,
  withMainActivity,
} = require('expo/config-plugins');

const PLUGIN_NAME = 'astewrist-high-refresh-rate';
const PLUGIN_VERSION = '1.0.0';
const ONCREATE_TAG = `${PLUGIN_NAME}-oncreate`;
const FOCUS_TAG = `${PLUGIN_NAME}-focus`;
const METHODS_TAG = `${PLUGIN_NAME}-methods`;

const KOTLIN_HELPER_METHODS = `  private fun requestHighRefreshRate() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
    val targetWindow = window ?: return
    val activeDisplay: Display? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      display ?: legacyDefaultDisplay()
    } else {
      legacyDefaultDisplay()
    }
    val currentMode = activeDisplay?.mode ?: return
    val bestMode = activeDisplay.supportedModes
      .filter { m ->
        currentMode.physicalWidth == m.physicalWidth &&
          currentMode.physicalHeight == m.physicalHeight
      }
      .maxByOrNull { it.refreshRate }
      ?: currentMode

    val attrs = targetWindow.attributes ?: return
    var changed = false
    if (attrs.preferredDisplayModeId != bestMode.modeId) {
      attrs.preferredDisplayModeId = bestMode.modeId
      changed = true
    }
    if (attrs.preferredRefreshRate != bestMode.refreshRate) {
      attrs.preferredRefreshRate = bestMode.refreshRate
      changed = true
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
      // Keep Android 15+ Adaptive Refresh Rate (ARR) and touch frame-rate boost active.
      if (!attrs.getFrameRateBoostOnTouchEnabled()) {
        attrs.setFrameRateBoostOnTouchEnabled(true)
        changed = true
      }
      if (!attrs.isFrameRatePowerSavingsBalanced()) {
        attrs.setFrameRatePowerSavingsBalanced(true)
        changed = true
      }
    }
    if (changed) {
      targetWindow.attributes = attrs
    }
  }

  @Suppress("DEPRECATION")
  private fun legacyDefaultDisplay(): Display? = windowManager?.defaultDisplay`;

const KOTLIN_FOCUS_OVERRIDE = `  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      requestHighRefreshRate()
    }
  }

`;

function appendGeneratedClassBlock(contents, tag, newSrc) {
  const comment = '  //';
  const header = CodeGenerator.createGeneratedHeaderComment(newSrc, tag, comment);
  if (contents.includes(header)) {
    return contents;
  }

  const sanitized = CodeGenerator.removeGeneratedContents(contents, tag) ?? contents;
  const block = `\n${header}\n${newSrc}\n${comment} @generated end ${tag}\n`;
  return AndroidConfig.CodeMod.appendContentsInsideDeclarationBlock(
    sanitized,
    'class MainActivity',
    block
  );
}

function patchKotlinMainActivity(src) {
  let contents = AndroidConfig.CodeMod.addImports(
    src,
    ['android.os.Build', 'android.view.Display'],
    false
  );

  // Request peak native-resolution refresh rate immediately after super.onCreate(...)
  contents = CodeGenerator.mergeContents({
    src: contents,
    newSrc: '    requestHighRefreshRate()',
    tag: ONCREATE_TAG,
    anchor: /super\.onCreate\([^)]*\)/,
    offset: 1,
    comment: '    //',
  }).contents;

  // Strip our previous methods block first so we accurately detect any external focus override.
  const withoutOwnMethods =
    CodeGenerator.removeGeneratedContents(contents, METHODS_TAG) ?? contents;
  const hasExternalFocusOverride = /override\s+fun\s+onWindowFocusChanged\s*\(/.test(
    withoutOwnMethods
  );

  if (hasExternalFocusOverride) {
    contents = CodeGenerator.mergeContents({
      src: contents,
      newSrc: '    if (hasFocus) {\n      requestHighRefreshRate()\n    }',
      tag: FOCUS_TAG,
      anchor: /super\.onWindowFocusChanged\([^)]*\)/,
      offset: 1,
      comment: '    //',
    }).contents;
    contents = appendGeneratedClassBlock(contents, METHODS_TAG, KOTLIN_HELPER_METHODS);
  } else {
    contents = CodeGenerator.removeContents({
      src: contents,
      tag: FOCUS_TAG,
    }).contents;
    contents = appendGeneratedClassBlock(
      contents,
      METHODS_TAG,
      `${KOTLIN_FOCUS_OVERRIDE}${KOTLIN_HELPER_METHODS}`
    );
  }

  return contents;
}

const withHighRefreshRate = (config) =>
  withMainActivity(config, (modConfig) => {
    const { modResults } = modConfig;
    if (modResults.language !== 'kt') {
      throw new Error(
        `withHighRefreshRate expects Kotlin MainActivity.kt (received "${modResults.language}").`
      );
    }
    modResults.contents = patchKotlinMainActivity(modResults.contents);
    return modConfig;
  });

module.exports = createRunOncePlugin(withHighRefreshRate, PLUGIN_NAME, PLUGIN_VERSION);
module.exports.patchKotlinMainActivity = patchKotlinMainActivity;
