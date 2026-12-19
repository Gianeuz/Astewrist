const cues = require("./narration.json");

// Ride the score down just before speech, with a slower release in the gaps.
function musicLevel(seconds) {
  let level = 0.72;
  for (const { start, end } of cues) {
    if (seconds < start - 0.32) break;
    if (seconds > end + 0.65) continue;
    const ramp = Math.max(0, (start - seconds) / 0.32, (seconds - end) / 0.65);
    level = Math.min(level, 0.23 + 0.49 * ramp);
  }
  return level;
}

module.exports = { musicLevel };
