import React from "react";
import { musicLevel } from "./mix.cjs";
import NapWatch from "./NapWatch";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Easing,
  Img,
  Sequence,
  Track,
  delayRender,
  continueRender,
  cancelRender,
  interpolate,
  registerRoot,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const fonts = [
  ["Inter", "Inter_800ExtraBold", 800],
  ["Inter", "Inter_500Medium", 500],
  ["Mono", "JetBrainsMono_600SemiBold", 600],
];
const handle = delayRender("Astewrist typefaces");
Promise.all(
  fonts.map(async ([family, file, weight]) => {
    const face = new FontFace(
      family,
      "url(" + staticFile(file + ".ttf") + ")",
      { weight: String(weight) },
    );
    document.fonts.add(await face.load());
  }),
)
  .then(() => continueRender(handle))
  .catch(cancelRender);

const navy = "#071326",
  ice = "#eff6ff",
  mint = "#54efd4",
  blue = "#2267e5",
  gold = "#ffbe70";
const mono = { fontFamily: "Mono", fontWeight: 600, letterSpacing: 1 };
const center = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
const move = (v, a, b, lo = 0, hi = 1) =>
  interpolate(v, [a, b], [lo, hi], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.2, 0.78, 0.15, 1),
  });
const useSeconds = () => useCurrentFrame() / useVideoConfig().fps;

function Field({ light = false, x = 960, warm = false }) {
  const t = useSeconds();
  const glow = warm ? "#643438" : light ? "#b5d9ff" : "#153f85";
  const color = light ? "#4984c5" : "#81b7ff";
  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        background:
          "radial-gradient(ellipse 930px 880px at " +
          x +
          "px 49%, " +
          glow +
          " 0%, " +
          (light ? ice : navy) +
          " 93%)",
      }}
    >
      <svg width="1920" height="1080">
        <defs>
          <pattern
            id="dots"
            width="42"
            height="42"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.45" fill={color} />
          </pattern>
        </defs>
        <rect width="1920" height="1080" opacity=".15" fill="url(#dots)" />
        <g transform={"translate(" + x + " 540)"}>
          {[310, 406, 510, 633, 780].map((r, i) => (
            <g
              key={r}
              transform={"rotate(" + (i * 126 + 8 * t * (i % 2 ? -1 : 1)) + ")"}
            >
              <circle
                r={r}
                fill="none"
                stroke={color}
                strokeWidth="1.5"
                opacity={0.25 - i * 0.035}
              />
              <circle
                cx={r}
                r={i % 2 ? 5 : 7}
                fill={light ? blue : mint}
                opacity={0.65 - i * 0.085}
              />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
}

function Signal({ color = mint }) {
  const t = useSeconds();
  return (
    <div style={{ ...center, gap: 7, height: 44 }}>
      {[13, 28, 40, 25, 12].map((h, i) => (
        <div
          key={i}
          style={{
            height: h * (0.8 + 0.2 * Math.sin(t * 9 - i)),
            width: 6,
            borderRadius: 6,
            background: color,
          }}
        />
      ))}
    </div>
  );
}
function Copy({
  label,
  first,
  last,
  body,
  right = false,
  light = false,
  accent = light ? blue : mint,
  size = 102,
}) {
  const t = useSeconds();
  const lift = (d) => ({
    opacity: move(t, d, d + 0.38),
    transform: "translateY(" + move(t, d, d + 0.6, 54, 0) + "px)",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: right ? 912 : 138,
        width: 900,
        top: 535,
        transform: "translateY(-50%)",
        color: light ? navy : ice,
      }}
    >
      <div
        style={{
          ...mono,
          ...lift(0),
          display: "flex",
          gap: 22,
          alignItems: "center",
          fontSize: 29,
          color: accent,
          letterSpacing: 2.5,
          marginBottom: 37,
        }}
      >
        <Signal color={accent} />
        {label}
      </div>
      <div
        style={{
          fontSize: size,
          letterSpacing: -size * 0.058,
          lineHeight: 1.055,
          fontWeight: 800,
          whiteSpace: "nowrap",
        }}
      >
        <div style={lift(0.04)}>{first}</div>
        <div style={{ ...lift(0.13), color: accent }}>{last}</div>
      </div>
      <div
        style={{
          ...lift(0.25),
          marginTop: 43,
          fontSize: 42,
          letterSpacing: -1.15,
          fontWeight: 500,
          lineHeight: 1.36,
          whiteSpace: "pre-line",
          color: light ? "#384f71" : "#bdd1ef",
        }}
      >
        {body}
      </div>
    </div>
  );
}

// Device dimensions and tap coordinates use the 390 × 844 capture viewport.
function Device({
  shot,
  x = 1430,
  scale = 1.07,
  top = 88,
  tilt = 0,
  shots = [],
  taps = [],
  delay = 0,
}) {
  const t = useSeconds() - delay;
  const intro = move(t, 0, 0.71);
  const z = scale * (0.953 + 0.047 * intro + 0.006 * Math.sin(t * 1.3));
  const y = top + (1 - intro) * 150 + Math.sin(t * 1.3) * 4;
  return (
    <div
      style={{
        position: "absolute",
        width: 420,
        height: 874,
        top: y,
        left: x - 210,
        transformOrigin: "top center",
        opacity: move(t, 0, 0.32),
        transform:
          "perspective(2400px) rotateY(" +
          (1 - intro) * -12 +
          "deg) rotate(" +
          tilt +
          "deg) scale(" +
          z +
          ")",
        background:
          "linear-gradient(115deg,#dcecff,#576981 13%,#1d293c 29%,#7a90ab 52%,#23344b 80%,#b8cbe4)",
        borderRadius: 53,
        boxShadow: "0 34px 63px #00133948, 0 9px 20px #03091842",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 3,
          background: "#040910",
          borderRadius: 50,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 15,
          overflow: "hidden",
          borderRadius: 39,
          background: navy,
        }}
      >
        {[[0, shot], ...shots].map(([at, name], i, all) => {
          if (t < at - 0.24 || (all[i + 1] && t > all[i + 1][0] + 0.31))
            return null;
          const enter = i ? move(t, at, at + 0.27) : 1;
          return (
            <Img
              key={name}
              src={staticFile("screens/" + name + ".png")}
              style={{
                position: "absolute",
                inset: 0,
                width: 390,
                height: 844,
                opacity: enter,
                transform: "translateX(" + (1 - enter) * 14 + "px)",
              }}
            />
          );
        })}
        {taps.map(([at, cx, cy]) => {
          const f = move(t, at - 0.42, at + 0.15);
          return f > 0 && f < 1 ? (
            <div
              key={at}
              style={{
                position: "absolute",
                left: cx - 38,
                top: cy - 38,
                width: 76,
                height: 76,
                borderRadius: 80,
                border: "3px solid white",
                background: "#9ef9ff70",
                transform: "scale(" + f + ")",
                opacity: 1 - f * f,
              }}
            />
          ) : null;
        })}
      </div>
    </div>
  );
}

function Shot({
  right = false,
  light = false,
  shot,
  shots,
  taps,
  scale,
  top,
  ...copy
}) {
  const x = right ? 483 : 1437;
  return (
    <AbsoluteFill>
      <Field x={x} light={light} />
      <Device {...{ x, shot, shots, taps, scale, top }} />
      <Copy {...{ right, light, ...copy }} />
    </AbsoluteFill>
  );
}

function Problem() {
  const { fps } = useVideoConfig();
  const t = useSeconds();
  const late = t >= 4;
  const percent = late ? 63 : 62;
  const rise = move(t, 0, 0.7, 80, 0);
  return (
    <AbsoluteFill>
      <Field warm x={1460} />
      <div
        style={{
          position: "absolute",
          top: 274 + rise,
          left: 1060,
          transform: "rotate(" + move(t, 0, 7.99, -5, 1) + "deg)",
          width: 718,
        }}
      >
        <div
          style={{
            ...mono,
            background: "#09101efc",
            border: "3px solid #495269",
            borderRadius: 32,
            overflow: "hidden",
            boxShadow: "0 34px 70px #020511a0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "26px 36px",
              background: "#20293b",
            }}
          >
            {["#ff8375", "#ffd078", "#58dbbd"].map((c) => (
              <div
                key={c}
                style={{
                  width: 19,
                  height: 19,
                  borderRadius: 20,
                  background: c,
                }}
              />
            ))}
            <div style={{ fontSize: 25, marginLeft: 107, color: "#bac9e5" }}>
              train.py
            </div>
          </div>
          <div style={{ padding: "55px 45px 75px", color: ice, fontSize: 34 }}>
            <span style={{ color: mint }}>$ </span>python train.py
            <div
              style={{
                color: gold,
                fontSize: 88,
                marginTop: 49,
                display: "flex",
                alignItems: "center",
                gap: 37,
              }}
            >
              <div
                style={{
                  width: 69,
                  height: 69,
                  borderRadius: 80,
                  border: "8px solid #433538",
                  borderTopColor: gold,
                  transform: "rotate(" + t * 310 + "deg)",
                }}
              />
              {percent}%
            </div>
            <div
              style={{
                background: "#253350",
                height: 15,
                borderRadius: 10,
                marginTop: 26,
              }}
            >
              <div
                style={{
                  height: 15,
                  width: percent + "%",
                  borderRadius: 10,
                  background: gold,
                }}
              />
            </div>
          </div>
        </div>
        <div
          style={{
            ...mono,
            fontSize: 27,
            marginTop: 36,
            textAlign: "center",
            color: "#f5d4bd",
          }}
        >
          ResNet50 Fine-tune
        </div>
      </div>
      <Sequence durationInFrames={4 * fps}>
        <Copy
          label="11:47 PM"
          first="Exam at 8."
          last="Code still running."
          size={92}
          accent={gold}
          body={"You’ve got one night to review."}
        />
      </Sequence>
      <Sequence from={4 * fps}>
        <Copy
          label="12:07 AM"
          first="20 minutes."
          last="Just 1% more."
          size={100}
          accent={gold}
          body={"What if you could study while\nyour laptop did the work?"}
        />
      </Sequence>
    </AbsoluteFill>
  );
}

function Brand({ end = false, line }) {
  const t = useSeconds();
  return (
    <AbsoluteFill style={{ ...center, color: ice }}>
      <Field />
      <div
        style={{
          ...center,
          position: "absolute",
          flexDirection: "column",
          transform: "translateY(-15px)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 224,
            height: 224,
            transform: "scale(" + move(t, 0, 0.54, 0.6, 1) + ")",
            opacity: move(t, 0, 0.38),
            boxShadow: "0 15px 80px #348aff55",
            borderRadius: 53,
          }}
        >
          {["base", "prompt", "cursor", "inner", "outer"].map((piece, i) => (
            <Img
              key={piece}
              src={staticFile("launch-" + piece + ".png")}
              style={{
                position: "absolute",
                inset: 0,
                width: 224,
                opacity: move(t, i * 0.11, i * 0.11 + 0.19),
              }}
            />
          ))}
        </div>
        <div
          style={{
            fontWeight: 800,
            fontSize: 155,
            letterSpacing: -9,
            marginTop: 22,
            opacity: move(t, 0.1, 0.65),
            transform: "translateY(" + move(t, 0.1, 0.7, 56, 0) + "px)",
          }}
        >
          Astewrist<span style={{ color: mint }}>.</span>
        </div>
        {line && (
          <div
            style={{
              marginTop: 16,
              fontSize: end ? 72 : 57,
              fontWeight: 500,
              letterSpacing: -2,
              maxWidth: 1600,
              textAlign: "center",
              opacity: end ? move(t, 2.08, 2.5) : move(t, 0.52, 0.93),
              transform: end
                ? "translateY(" + move(t, 2.08, 2.75, 24, 0) + "px)"
                : undefined,
            }}
          >
            {line}
          </div>
        )}
        {end && (
          <div
            style={{
              ...mono,
              marginTop: 73,
              color: mint,
              fontSize: 32,
              opacity: move(t, 3.78, 4.22),
            }}
          >
            Open Astewrist. Start a session.
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

function Desk() {
  const t = useSeconds();
  return (
    <AbsoluteFill>
      <Field light />
      <div
        style={{
          textAlign: "center",
          position: "absolute",
          top: 82,
          width: "100%",
          color: navy,
        }}
      >
        <div style={{ ...mono, color: blue, fontSize: 31, letterSpacing: 4 }}>
          STUDY TOOLS
        </div>
        <div
          style={{
            fontSize: 92,
            fontWeight: 800,
            letterSpacing: -5,
            marginTop: 16,
          }}
        >
          Plan the next session.
        </div>
      </div>
      {["study", "plan", "progress"].map((shot, i) => (
        <React.Fragment key={shot}>
          <div
            style={{
              position: "absolute",
              left: 100 + i * 560,
              width: 600,
              textAlign: "center",
              top: 292,
              fontSize: 39,
              color: blue,
              letterSpacing: -1.5,
              opacity: move(t, 0.16 + i * 0.42, 0.55 + i * 0.42),
            }}
          >
            {["Retry mistakes", "Set a daily goal", "Track your streak"][i]}
          </div>
          <Device
            shot={shot}
            x={400 + i * 560}
            scale={1.17}
            top={383}
            delay={0.14 + i * 0.42}
          />
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
}

function Modes() {
  const t = useSeconds();
  const idx = Math.min(3, Math.max(0, Math.floor((t - 0.06) / 1.22)));
  return (
    <AbsoluteFill>
      <Field light x={1425} />
      <div style={{ position: "absolute", left: 144, top: 160, color: navy }}>
        <div style={{ ...mono, color: blue, fontSize: 30, letterSpacing: 3 }}>
          START SESSION
        </div>
        <div
          style={{
            fontSize: 99,
            fontWeight: 800,
            letterSpacing: -5,
            margin: "20px 0 58px",
          }}
        >
          Pick your pace.
        </div>
        {["Deep Work", "Quiz/Exam", "Overnight", "Build"].map((label, i) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 29,
              height: 120,
              opacity: move(t, i * 0.08, i * 0.08 + 0.34),
              transform: "translateX(" + (idx === i ? 22 : 0) + "px)",
            }}
          >
            <span
              style={{
                ...mono,
                fontSize: 34,
                color: idx === i ? blue : "#7d90a9",
              }}
            >
              0{i + 1}
            </span>
            <span
              style={{
                fontSize: 68,
                fontWeight: 800,
                letterSpacing: -3,
                color: idx === i ? blue : "#5d7391",
              }}
            >
              {label}
            </span>
          </div>
        ))}
      </div>
      <Device
        shot="modes"
        shots={[
          [1.28, "quiz"],
          [2.5, "overnight"],
          [3.72, "build"],
        ]}
        taps={[
          [1.28, 298, 422],
          [2.5, 111, 579],
          [3.72, 306, 568],
        ]}
        x={1425}
        top={-228}
        scale={1.65}
      />
    </AbsoluteFill>
  );
}

function Film({ narration }) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        fontFamily: "Inter",
        fontWeight: 500,
        background: navy,
        overflow: "hidden",
      }}
    >
      <Audio
        src={staticFile("score.wav")}
        volume={narration ? (frame) => musicLevel(frame / fps) : 1}
      />
      {narration && <Audio src={staticFile("narration.wav")} />}
      <Track name="One night with Astewrist">
        <Sequence name="The wait" durationInFrames={8 * fps}>
          <Problem />
        </Sequence>
        <Sequence
          name="Meet Astewrist"
          from={8 * fps}
          durationInFrames={4 * fps}
        >
          <Brand line="Turn waiting time into study time." />
        </Sequence>
        <Sequence
          name="Welcome and Home"
          from={12 * fps}
          durationInFrames={4.5 * fps}
        >
          <Shot
            light
            label="WELCOME  /  HOME"
            first="Start with"
            last="one goal."
            body={
              "Sign in or try a guest session.\nGuest activity is temporary."
            }
            shot="welcome"
            shots={[[2.15, "home"]]}
            taps={[[2.15, 290, 676]]}
          />
        </Sequence>
        <Sequence
          name="Laptop pairing"
          from={16.5 * fps}
          durationInFrames={3.5 * fps}
        >
          <Shot
            label="LAPTOP PAIRING  /  DEMO"
            first="Let the code"
            last="run."
            body={"Sign in and pair your laptop.\nRun the job with Astewrist."}
            shot="cli"
            scale={1.82}
            top={-370}
          />
        </Sequence>
        <Sequence
          name="Alert output"
          from={20 * fps}
          durationInFrames={4 * fps}
        >
          <Shot
            right
            label="ALERT OUTPUT"
            first="A buzz."
            last="A tone. Or both."
            size={96}
            body={
              "Choose phone vibration or earbud\ncues. No wristband needed."
            }
            shot="alerts"
            shots={[[2, "output"]]}
            taps={[[2, 248, 509]]}
            scale={1.42}
            top={61}
          />
        </Sequence>
        <Sequence
          name="Bluetooth wearable"
          from={24 * fps}
          durationInFrames={5.5 * fps}
        >
          <Shot
            light
            label="WEB BLUETOOTH  /  DEMO"
            first="Pair your"
            last="wearable."
            body={"Choose a wristband or smartwatch\nwith Astewrist support."}
            shot="band-pair"
            shots={[[2.68, "band-linked"]]}
            taps={[[2.68, 195, 666]]}
            scale={1.66}
            top={-311}
          />
        </Sequence>
        <Sequence
          name="Power nap"
          from={29.5 * fps}
          durationInFrames={6.5 * fps}
        >
          <Field x={459} />
          <Device
            x={372}
            shot="band-nap"
            shots={[
              [2.9, "band-wake"],
              [5.8, "band-awake"],
            ]}
            scale={1.41}
            top={55}
          />
          <NapWatch />
          <Copy
            right
            label="OVERNIGHT  /  DEMO"
            first="Power nap?"
            last="Wake gently."
            body={"Keep Astewrist open. Tap your band\nto stop the vibration."}
          />
        </Sequence>
        <Sequence
          name="Four session modes"
          from={36 * fps}
          durationInFrames={5 * fps}
        >
          <Modes />
        </Sequence>
        <Sequence name="Deep Work" from={41 * fps} durationInFrames={4 * fps}>
          <Shot
            label="DEEP WORK"
            first="50 minutes."
            last="One lesson."
            body={
              "Set a timer with break reminders.\nKeep Astewrist open for alerts."
            }
            shot="focus"
            scale={1.47}
            top={64}
            taps={[[3.94, 187, 528]]}
          />
        </Sequence>
        <Sequence name="Reviewer" from={45 * fps} durationInFrames={5 * fps}>
          <Shot
            light
            right
            label="REVIEWER"
            first="Seven subjects."
            last="Where to start?"
            size={95}
            body={"Pick a lesson in Algorithms.\nThe timer keeps running."}
            shot="reviewer"
            shots={[
              [1.72, "subjects"],
              [3.32, "lesson"],
            ]}
            taps={[
              [1.72, 201, 480],
              [3.32, 209, 516],
            ]}
            scale={1.41}
            top={55}
          />
        </Sequence>
        <Sequence
          name="Active recall"
          from={50 * fps}
          durationInFrames={6 * fps}
        >
          <Shot
            label="FLASHCARDS"
            first="Think it over."
            last="Then reveal."
            body={"Rate each answer or mark a card\nto study again."}
            shot="question"
            shots={[[3, "answer"]]}
            taps={[[3, 201, 440]]}
            scale={1.71}
            top={-193}
          />
        </Sequence>
        <Sequence
          name="Private lectures"
          from={56 * fps}
          durationInFrames={4 * fps}
        >
          <Shot
            right
            label="LECTURE LIBRARY"
            first="Need the"
            last="original notes?"
            size={98}
            body={
              "Lecture PDFs require a verified\nCvSU account and admin approval."
            }
            shot="pdf"
            scale={1.48}
            top={-289}
          />
        </Sequence>
        <Sequence
          name="Exam builder"
          from={60 * fps}
          durationInFrames={6 * fps}
        >
          <Shot
            light
            label="EXAM BUILDER"
            first="Write your"
            last="own test."
            body={
              "Mix lessons, set a pass mark\nand choose when to see feedback."
            }
            shot="builder"
            shots={[[2.8, "preview"]]}
            taps={[
              [2.8, 199, 275],
              [5.97, 183, 494],
            ]}
            scale={1.38}
            top={75}
          />
        </Sequence>
        <Sequence
          name="Visual practice"
          from={66 * fps}
          durationInFrames={6 * fps}
        >
          <Shot
            right
            label="VISUAL CHALLENGE"
            first="Can you find"
            last="the mean?"
            body={
              "Try a chart problem. Check your\nanswer and see the calculation."
            }
            shot="graph"
            shots={[[3, "correct"]]}
            scale={1.38}
            top={32}
          />
        </Sequence>
        <Sequence name="Study tools" from={72 * fps} durationInFrames={6 * fps}>
          <Desk />
        </Sequence>
        <Sequence name="Gear demo" from={78 * fps} durationInFrames={6 * fps}>
          <Shot
            label="MY GEAR  /  SIMULATION"
            first="Laptop moved?"
            last="Feel the alert."
            size={100}
            accent={gold}
            body={
              "Try a motion alert or a leave-behind\nwarning with simulated tags."
            }
            shot="cleangear"
            shots={[[2.9, "alertgear"]]}
            scale={1.33}
            top={69}
          />
        </Sequence>
        <Sequence
          name="Personal settings"
          from={84 * fps}
          durationInFrames={4 * fps}
        >
          <Shot
            light
            right
            label="SETTINGS"
            first="English or"
            last="Filipino?"
            body={"Switch languages and choose\na light or dark theme."}
            shot="cleanprefs"
            shots={[[1.95, "cleanlight"]]}
            scale={1.22}
            top={31}
          />
        </Sequence>
        <Sequence
          name="Build alerts"
          from={88 * fps}
          durationInFrames={4 * fps}
        >
          <Shot
            label="BUILD  /  DEMO"
            first="That build?"
            last="Almost done."
            body={"At 94%, a quick cue tells you\nto head back to your laptop."}
            shot="job"
            scale={1.7}
            top={56}
          />
        </Sequence>
        <Sequence name="Completion" from={92 * fps} durationInFrames={4 * fps}>
          <Shot
            right
            label="ACTIVITY LOG  /  DEMO"
            first="Job complete."
            last="Lesson reviewed."
            size={93}
            body={"Check the result in Activity Log.\nThen close the laptop."}
            shot="jobs"
            scale={1.73}
            top={50}
          />
        </Sequence>
        <Sequence name="Signature" from={96 * fps} durationInFrames={6 * fps}>
          <Brand end line="Focus on what matters." />
        </Sequence>
      </Track>
    </AbsoluteFill>
  );
}
const Root = () => (
  <>
    <Composition
      id="Astewrist"
      component={Film}
      defaultProps={{ narration: true }}
      width={1920}
      height={1080}
      fps={24}
      durationInFrames={102 * 24}
    />
    <Composition
      id="Astewrist120"
      component={Film}
      defaultProps={{ narration: true }}
      width={1920}
      height={1080}
      fps={120}
      durationInFrames={102 * 120}
    />
  </>
);
registerRoot(Root);
