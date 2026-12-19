const { copyFileSync, mkdirSync, writeFileSync } = require("node:fs");
const cues = require("./narration.json");
for (const [family, weight] of [
  ["inter", "800ExtraBold"],
  ["inter", "500Medium"],
  ["jetbrains-mono", "600SemiBold"],
]) {
  const font = family === "inter" ? "Inter" : "JetBrainsMono";
  const file = font + "_" + weight + ".ttf";
  copyFileSync(
    "../node_modules/@expo-google-fonts/" + family + "/" + weight + "/" + file,
    "public/" + file,
  );
}
for (const piece of ["base", "inner", "outer", "cursor", "prompt"]) {
  const name = "launch-" + piece + ".png";
  copyFileSync("../apps/mobile/public/" + name, "public/" + name);
}

const stamp = (seconds) =>
  new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace(".", ",");

const subtitles = cues.map(({ start, end, text }, i) => {
  let caption = text;
  if (text.length > 42) {
    // Prefer a sentence or clause boundary near the middle of the cue.
    const breaks = [...text.matchAll(/ /g)].map((m) => m.index);
    const cost = (at) => {
      const width = Math.max(at, text.length - at - 1);
      const penalty = /[,.?!]/.test(text[at - 1]) ? 0 : 13;
      return width + penalty + Math.max(0, width - 46) * 4;
    };
    const at = breaks.sort((a, b) => cost(a) - cost(b))[0];
    if (at !== undefined) caption = text.slice(0, at) + "\n" + text.slice(at + 1);
  }
  return [i + 1, stamp(start) + " --> " + stamp(end), caption].join("\n");
});
mkdirSync("out", { recursive: true });
writeFileSync("out/Astewrist.srt", subtitles.join("\n\n") + "\n");
