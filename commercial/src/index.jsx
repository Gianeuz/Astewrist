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
  sky = "#5ea7ff",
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

function Field({ light = false, x = 960, warm = false, opacity = 1 }) {
  const t = useSeconds();
  const glow = warm ? "#643438" : light ? "#b5d9ff" : "#153f85";
  const color = light ? "#4984c5" : "#81b7ff";
  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        opacity,
        background:
          "radial-gradient(ellipse 950px 900px at " +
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
            id={"dots-" + (light ? "l" : warm ? "w" : "d")}
            width="42"
            height="42"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.45" fill={color} />
          </pattern>
        </defs>
        <rect
          width="1920"
          height="1080"
          opacity=".15"
          fill={"url(#dots-" + (light ? "l" : warm ? "w" : "d") + ")"}
        />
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
  pill,
  right = false,
  light = false,
  accent = light ? blue : mint,
  size = 100,
}) {
  const t = useSeconds();
  const lift = (d) => ({
    opacity: move(t, d, d + 0.36),
    transform: "translateY(" + move(t, d, d + 0.56, 50, 0) + "px)",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: right ? 912 : 132,
        width: 910,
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
          fontSize: 28,
          color: accent,
          letterSpacing: 2.5,
          marginBottom: 34,
        }}
      >
        <Signal color={accent} />
        {label}
      </div>
      <div
        style={{
          fontSize: size,
          letterSpacing: -size * 0.056,
          lineHeight: 1.05,
          fontWeight: 800,
          whiteSpace: "nowrap",
        }}
      >
        <div style={lift(0.05)}>{first}</div>
        <div style={{ ...lift(0.14), color: accent }}>{last}</div>
      </div>
      <div
        style={{
          ...lift(0.24),
          marginTop: 40,
          fontSize: 40,
          letterSpacing: -1.05,
          fontWeight: 500,
          lineHeight: 1.36,
          whiteSpace: "pre-line",
          color: light ? "#384f71" : "#bdd1ef",
        }}
      >
        {body}
      </div>
      {pill && (
        <div
          style={{
            ...mono,
            ...lift(0.36),
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            marginTop: 34,
            padding: "14px 26px",
            borderRadius: 18,
            fontSize: 23,
            color: light ? blue : mint,
            background: light ? "#dcebff" : "#10284acc",
            border: "2px solid " + (light ? "#9cc5ff" : "#2d5ea0"),
          }}
        >
          {pill}
        </div>
      )}
    </div>
  );
}

// Device dimensions and tap coordinates match the 390 x 844 capture viewport (4x PNGs = 1560 x 3376).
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
  const intro = move(t, 0, 0.68);
  const z = scale * (0.955 + 0.045 * intro + 0.005 * Math.sin(t * 1.3));
  const y = top + (1 - intro) * 145 + Math.sin(t * 1.3) * 3.5;
  return (
    <div
      style={{
        position: "absolute",
        width: 420,
        height: 874,
        top: y,
        left: x - 210,
        transformOrigin: "top center",
        opacity: move(t, 0, 0.3),
        transform:
          "perspective(2400px) rotateY(" +
          (1 - intro) * -11 +
          "deg) rotate(" +
          tilt +
          "deg) scale(" +
          z +
          ")",
        background:
          "linear-gradient(115deg,#dcecff,#576981 13%,#1d293c 29%,#7a90ab 52%,#23344b 80%,#b8cbe4)",
        borderRadius: 53,
        boxShadow: "0 36px 68px #00133952, 0 10px 22px #03091848",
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
          if (t < at - 0.24 || (all[i + 1] && t > all[i + 1][0] + 0.32))
            return null;
          const enter = i ? move(t, at, at + 0.28) : 1;
          return (
            <Img
              key={name + "-" + i}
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
        {taps.map(([at, cx, cy], idx) => {
          const f = move(t, at - 0.4, at + 0.16);
          return f > 0 && f < 1 ? (
            <div
              key={at + "-" + idx}
              style={{
                position: "absolute",
                left: cx - 38,
                top: cy - 38,
                width: 76,
                height: 76,
                borderRadius: 80,
                border: "3.5px solid white",
                background: "#9ef9ff78",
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
  const x = right ? 475 : 1445;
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
          top: 248 + rise,
          left: 1055,
          transform: "rotate(" + move(t, 0, 7.99, -4.5, 1) + "deg)",
          width: 726,
        }}
      >
        <div
          style={{
            ...mono,
            background: "#09101efc",
            border: "3px solid #495269",
            borderRadius: 32,
            overflow: "hidden",
            boxShadow: "0 36px 75px #020511a8",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "24px 34px",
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
            <div style={{ fontSize: 24, marginLeft: 96, color: "#bac9e5" }}>
              thinkpad-arch · train.py
            </div>
          </div>
          <div style={{ padding: "52px 44px 70px", color: ice, fontSize: 33 }}>
            <span style={{ color: mint }}>$ </span>python train.py --epochs 50
            <div
              style={{
                color: gold,
                fontSize: 88,
                marginTop: 46,
                display: "flex",
                alignItems: "center",
                gap: 36,
              }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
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
                height: 16,
                borderRadius: 10,
                marginTop: 26,
              }}
            >
              <div
                style={{
                  height: 16,
                  width: percent + "%",
                  borderRadius: 10,
                  background: gold,
                }}
              />
            </div>
            <div
              style={{
                marginTop: 26,
                fontSize: 22,
                color: "#9db0d1",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>ResNet50 Fine-tune</span>
              <span style={{ color: "#ff9a7a" }}>ETA 1h 48m</span>
            </div>
          </div>
        </div>
        <div
          style={{
            ...mono,
            display: "flex",
            justifyContent: "center",
            marginTop: 32,
          }}
        >
          <div
            style={{
              padding: "12px 26px",
              borderRadius: 999,
              background: "#351b23cc",
              border: "2px solid #914756",
              color: "#ffd6c2",
              fontSize: 24,
            }}
          >
            COSC 90 ALGORITHMS EXAM · 8:00 AM
          </div>
        </div>
      </div>
      <Sequence durationInFrames={4 * fps}>
        <Copy
          label="11:47 PM"
          first="Exam at 8."
          last="Run still crawling."
          size={90}
          accent={gold}
          body={"One night left to study—and you\ncan’t babysit a terminal."}
        />
      </Sequence>
      <Sequence from={4 * fps}>
        <Copy
          label="12:07 AM"
          first="20 minutes."
          last="Just 1% more."
          size={98}
          accent={gold}
          body={"What if you could study or nap\nwhile your laptop did the work?"}
        />
      </Sequence>
    </AbsoluteFill>
  );
}

function Brand({ end = false, line }) {
  const t = useSeconds();
  const starSpin = move(t, 0.08, 1.35, -240, 0);
  return (
    <AbsoluteFill style={{ ...center, color: ice }}>
      <Field />
      <div
        style={{
          ...center,
          position: "absolute",
          flexDirection: "column",
          transform: "translateY(-14px)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 230,
            height: 230,
            transform: "scale(" + move(t, 0, 0.56, 0.62, 1) + ")",
            opacity: move(t, 0, 0.36),
            boxShadow: "0 18px 88px #348aff66",
            borderRadius: 54,
          }}
        >
          <Img
            src={staticFile("launch-braces.png")}
            style={{
              position: "absolute",
              inset: 0,
              width: 230,
              opacity: move(t, 0, 0.24),
            }}
          />
          <Img
            src={staticFile("launch-asterisk.png")}
            style={{
              position: "absolute",
              inset: 0,
              width: 230,
              opacity: move(t, 0.1, 0.34),
              transform: "rotate(" + starSpin + "deg)",
            }}
          />
        </div>
        <div
          style={{
            fontWeight: 800,
            fontSize: 156,
            letterSpacing: -9,
            marginTop: 22,
            opacity: move(t, 0.12, 0.65),
            transform: "translateY(" + move(t, 0.12, 0.68, 54, 0) + "px)",
          }}
        >
          Astewrist<span style={{ color: mint }}>.</span>
        </div>
        {line && (
          <div
            style={{
              marginTop: 18,
              fontSize: end ? 74 : 56,
              fontWeight: 500,
              letterSpacing: -2,
              maxWidth: 1620,
              textAlign: "center",
              opacity: end ? move(t, 2.05, 2.52) : move(t, 0.5, 0.92),
              transform: end
                ? "translateY(" + move(t, 2.05, 2.7, 24, 0) + "px)"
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
              marginTop: 72,
              color: mint,
              fontSize: 32,
              opacity: move(t, 3.6, 4.1),
            }}
          >
            Open Astewrist. Start a session.
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

// Animated Bluetooth BLE pairing scene with concentric live signal indicator
function WearablePairScene() {
  const t = useSeconds();
  const linked = t >= 2.75;
  return (
    <AbsoluteFill>
      <Field light x={1445} />
      {/* Subtle animated BLE radio waves behind phone */}
      <svg
        width="1920"
        height="1080"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {[0, 1, 2].map((i) => {
          const cycle = (t * 0.72 + i * 0.33) % 1;
          const r = 240 + cycle * 260;
          return (
            <circle
              key={i}
              cx="1445"
              cy="520"
              r={r}
              fill="none"
              stroke={linked ? "#10b981" : blue}
              strokeWidth={linked ? 3.5 : 2.5}
              opacity={(1 - cycle) * 0.45}
            />
          );
        })}
      </svg>
      <Device
        x={1445}
        shot="band-pair"
        shots={[[2.75, "band-linked"]]}
        taps={[[2.75, 195, 326]]}
        scale={1.22}
        top={34}
      />
      <Copy
        light
        label="WEB BLUETOOTH  /  BLE DEMO"
        first="Pair your"
        last="wearable."
        body={
          "Connect a compatible Bluetooth\nwristband or smartwatch over BLE\nfor live battery & haptic alerts."
        }
        pill={
          linked
            ? "CONNECTED · ASTEWRIST DEMO BAND · 85%"
            : "BLE GATT · 6e400001 · READY TO PAIR"
        }
      />
    </AbsoluteFill>
  );
}

function ModesScene() {
  const t = useSeconds();
  const idx = Math.min(3, Math.max(0, Math.floor((t - 0.1) / 1.55)));
  const items = [
    ["Deep Work", "Pomodoro blocks & 9 ambient sounds"],
    ["Quiz/Exam", "Strictly silent checkpoints"],
    ["Overnight", "Power nap wake-up or Stay awake"],
    ["Build", "Laptop CLI completion & crash alerts"],
  ];
  return (
    <AbsoluteFill>
      <Field light x={1435} />
      <div style={{ position: "absolute", left: 132, top: 130, color: navy }}>
        <div style={{ ...mono, color: blue, fontSize: 28, letterSpacing: 3 }}>
          START SESSION
        </div>
        <div
          style={{
            fontSize: 94,
            fontWeight: 800,
            letterSpacing: -5,
            margin: "18px 0 44px",
          }}
        >
          Pick your pace.
        </div>
        {items.map(([label, desc], i) => {
          const active = idx === i;
          return (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                height: 132,
                opacity: move(t, i * 0.08, i * 0.08 + 0.34),
                transform: "translateX(" + (active ? 24 : 0) + "px)",
              }}
            >
              <span
                style={{
                  ...mono,
                  fontSize: 32,
                  color: active ? blue : "#7d90a9",
                }}
              >
                0{i + 1}
              </span>
              <div>
                <div
                  style={{
                    fontSize: 62,
                    fontWeight: 800,
                    letterSpacing: -2.6,
                    lineHeight: 1.05,
                    color: active ? blue : "#5d7391",
                  }}
                >
                  {label}
                </div>
                <div
                  style={{
                    fontSize: 27,
                    fontWeight: 500,
                    color: active ? "#274166" : "#7e91ab",
                    marginTop: 4,
                  }}
                >
                  {desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Device
        shot="modes-deep"
        shots={[
          [1.65, "modes-exam"],
          [3.2, "modes-overnight"],
          [4.75, "modes-build"],
        ]}
        taps={[
          [1.65, 287, 241],
          [3.2, 105, 386],
          [4.75, 287, 386],
        ]}
        x={1435}
        top={42}
        scale={1.18}
      />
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
          top: 72,
          width: "100%",
          color: navy,
        }}
      >
        <div style={{ ...mono, color: blue, fontSize: 29, letterSpacing: 4 }}>
          DAILY INSIGHT & STUDY TOOLS
        </div>
        <div
          style={{
            fontSize: 88,
            fontWeight: 800,
            letterSpacing: -4.8,
            marginTop: 14,
          }}
        >
          See what to review next.
        </div>
      </div>
      {["brief", "plan", "progress"].map((shot, i) => (
        <React.Fragment key={shot}>
          <div
            style={{
              position: "absolute",
              left: 100 + i * 560,
              width: 600,
              textAlign: "center",
              top: 274,
              fontSize: 38,
              fontWeight: 800,
              color: blue,
              letterSpacing: -1.4,
              opacity: move(t, 0.14 + i * 0.36, 0.52 + i * 0.36),
            }}
          >
            {["Daily Insight & Tasks", "Study plan", "Streaks & XP"][i]}
          </div>
          <Device
            shot={shot}
            x={400 + i * 560}
            scale={1.12}
            top={358}
            delay={0.12 + i * 0.36}
          />
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
}

// Smooth Navy Dark -> Crisp Light + EN -> FIL transformation scene
function ThemeLangScene() {
  const t = useSeconds();
  const toLight = move(t, 1.55, 2.15);
  return (
    <AbsoluteFill>
      <Field x={475} />
      <Field light x={475} opacity={toLight} />
      <Device
        x={475}
        shot="settings-dark"
        shots={[
          [1.65, "settings-fil-light"],
          [3.35, "home-light"],
        ]}
        scale={1.15}
        top={48}
      />
      <div style={{ opacity: 1 - toLight }}>
        <Copy
          right
          label="SETTINGS  /  EN · FIL"
          first="English or"
          last="Filipino?"
          body={
            "Switch languages instantly, or\ntoggle Midnight Navy Dark and\ncrisp Light mode."
          }
        />
      </div>
      <div style={{ opacity: toLight }}>
        <Copy
          right
          light
          label="LIGHT MODE  /  BILINGUAL"
          first="English or"
          last="Filipino?"
          body={
            "Switch languages instantly, or\ntoggle Midnight Navy Dark and\ncrisp Light mode."
          }
        />
      </div>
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
        {/* 1. Problem (0 - 8s) */}
        <Sequence name="The Problem" durationInFrames={8 * fps}>
          <Problem />
        </Sequence>

        {/* 2. Brand Reveal (8 - 12s) */}
        <Sequence
          name="Meet Astewrist"
          from={8 * fps}
          durationInFrames={4 * fps}
        >
          <Brand line="Turn waiting time into focused study time." />
        </Sequence>

        {/* 3. Welcome & Redesigned Home Dashboard (12 - 17.5s) */}
        <Sequence
          name="Welcome and Home"
          from={12 * fps}
          durationInFrames={5.5 * fps}
        >
          <Shot
            light
            label="WELCOME  /  HOME DASHBOARD"
            first="Start from"
            last="one dashboard."
            size={94}
            body={
              "Sign in with CvSU or try guest mode.\nOne-tap Quick focus, Daily Insight,\nand time-based study picks."
            }
            shot="welcome"
            shots={[[2.1, "home"]]}
            taps={[[2.1, 287, 659]]}
            scale={1.12}
            top={56}
          />
        </Sequence>

        {/* 4. Dedicated Laptop CLI Pairing (17.5 - 22s) */}
        <Sequence
          name="Laptop CLI Pairing"
          from={17.5 * fps}
          durationInFrames={4.5 * fps}
        >
          <Shot
            label="LAPTOP CLI  /  BUILD WATCH"
            first="Let the code"
            last="run itself."
            body={
              "Pair Windows, macOS, or Linux CLI.\nGet alerted when jobs finish,\nfail, or lose heartbeat."
            }
            pill="$ astewrist run python train.py"
            shot="cli"
            scale={1.16}
            top={46}
          />
        </Sequence>

        {/* 5. Multi-Channel Alert Output & Earbuds Chime (22 - 27.5s) */}
        <Sequence
          name="Alert Output"
          from={22 * fps}
          durationInFrames={5.5 * fps}
        >
          <Shot
            right
            label="MULTI-CHANNEL ALERTS"
            first="A buzz."
            last="A chime. Or both."
            size={94}
            body={
              "No wristband required. Pick phone\nvibration, Soft Chime earbud cues,\nor synchronized alerts."
            }
            shot="alerts"
            shots={[[2.45, "output"]]}
            taps={[[2.45, 210, 494]]}
            scale={1.15}
            top={48}
          />
        </Sequence>

        {/* 6. Bluetooth Wristband / Smartwatch Pairing (27.5 - 33.5s) */}
        <Sequence
          name="Bluetooth Wearable Pairing"
          from={27.5 * fps}
          durationInFrames={6 * fps}
        >
          <WearablePairScene />
        </Sequence>

        {/* 7. Overnight Power Nap & Escalating Wrist Vibration Hero (33.5 - 42.5s) */}
        <Sequence
          name="Power Nap Wrist Vibration"
          from={33.5 * fps}
          durationInFrames={9 * fps}
        >
          <Field x={460} />
          <Device
            x={358}
            shot="band-nap"
            shots={[
              [3.2, "band-wake"],
              [7.65, "band-awake"],
            ]}
            scale={1.14}
            top={52}
          />
          <NapWatch />
          <Copy
            right
            label="OVERNIGHT  /  POWER NAP"
            first="Power nap?"
            last="Wake gently."
            accent={gold}
            body={
              "Zero alerts before wake time.\nEscalating wrist pulses wake you—\ntap your band to silence."
            }
            pill="COMPATIBLE BLE WRISTBAND / SMARTWATCH"
          />
        </Sequence>

        {/* 8. Four Session Modes (42.5 - 49s) */}
        <Sequence
          name="Four Session Modes"
          from={42.5 * fps}
          durationInFrames={6.5 * fps}
        >
          <ModesScene />
        </Sequence>

        {/* 9. Deep Work Active Session (49 - 53.5s) */}
        <Sequence
          name="Deep Work Active"
          from={49 * fps}
          durationInFrames={4.5 * fps}
        >
          <Shot
            label="DEEP WORK  /  ACTIVE TIMER"
            first="50 minutes."
            last="Zero drift."
            body={
              "Solid focus card, calm Armed state,\nand 9 ambient sound loops.\nJump straight to your Reviewer."
            }
            shot="focus"
            scale={1.15}
            top={48}
            taps={[[3.85, 290, 503]]}
          />
        </Sequence>

        {/* 10. 2-Segment Reviewer & Instant "Big O" Concept Search (53.5 - 60.5s) */}
        <Sequence
          name="Reviewer & Big O Search"
          from={53.5 * fps}
          durationInFrames={7 * fps}
        >
          <Shot
            light
            right
            label="REVIEWER  /  CONCEPT SEARCH"
            first="Seven subjects."
            last="Find “Big O” fast."
            size={92}
            body={
              "515 cards & 61 lecture PDFs.\nSearch any concept and practice\nwhile your mini timer stays live."
            }
            shot="reviewer-subjects"
            shots={[
              [2.05, "reviewer-search"],
              [4.7, "lesson"],
            ]}
            taps={[
              [2.05, 212, 284],
              [4.7, 322, 403],
            ]}
            scale={1.14}
            top={50}
          />
        </Sequence>

        {/* 11. Active Recall Feedback & Private Lecture PDFs (60.5 - 67s) */}
        <Sequence
          name="Active Recall & PDFs"
          from={60.5 * fps}
          durationInFrames={6.5 * fps}
        >
          <Shot
            label="ACTIVE RECALL  /  LECTURES"
            first="Honest checks."
            last="Verified PDFs."
            size={96}
            body={
              "Instant explanations, Hard/Medium/Easy\nrating, and school lecture PDFs\ngated by verified CvSU accounts."
            }
            shot="question"
            shots={[
              [2.15, "answer"],
              [4.35, "pdf"],
            ]}
            taps={[[2.15, 195, 393]]}
            scale={1.15}
            top={48}
          />
        </Sequence>

        {/* 12. Lesson Games, Lesson Quest & Boss Battle (67 - 74s) */}
        <Sequence
          name="Lesson Games & Boss Battle"
          from={67 * fps}
          durationInFrames={7 * fps}
        >
          <Shot
            right
            label="PRACTICE & TOOLS  /  GAMES"
            first="Lesson Quest."
            last="Boss Battles."
            accent={sky}
            body={
              "Six study puzzles, Lesson Quest,\nand Boss Battles vs Loop Warden\nwith hearts, energy, and 3 stars."
            }
            shot="practice-tools"
            shots={[
              [2.15, "games-hub"],
              [4.45, "boss-battle"],
            ]}
            taps={[
              [2.15, 200, 521],
              [4.45, 220, 431],
            ]}
            scale={1.15}
            top={48}
          />
        </Sequence>

        {/* 13. Custom Exam Builder & Visual Chart Math (74 - 81.5s) */}
        <Sequence
          name="Custom Exam Builder"
          from={74 * fps}
          durationInFrames={7.5 * fps}
        >
          <Shot
            light
            label="CUSTOM EXAM BUILDER"
            first="Build your test."
            last="Solve live charts."
            size={92}
            body={
              "Ten question formats, editable bar\ncharts and weighted graphs—with\ninstant worked calculations."
            }
            shot="builder"
            shots={[
              [1.9, "preview"],
              [3.7, "graph"],
              [5.55, "correct"],
            ]}
            taps={[
              [1.9, 207, 286],
              [3.7, 207, 500],
            ]}
            scale={1.15}
            top={48}
          />
        </Sequence>

        {/* 14. Daily Insight, Study Plan & Progress (81.5 - 87s) */}
        <Sequence
          name="Daily Insight & Progress"
          from={81.5 * fps}
          durationInFrames={5.5 * fps}
        >
          <Desk />
        </Sequence>

        {/* 15. Bilingual EN/FIL & Light/Dark Themes (87 - 92s) */}
        <Sequence
          name="Bilingual & Themes"
          from={87 * fps}
          durationInFrames={5 * fps}
        >
          <ThemeLangScene />
        </Sequence>

        {/* 16. Build Complete & Date-Grouped Activity Log (92 - 98s) */}
        <Sequence
          name="Build Complete & Activity Log"
          from={92 * fps}
          durationInFrames={6 * fps}
        >
          <Shot
            label="BUILD ALERT  /  ACTIVITY LOG"
            first="Job complete."
            last="Review done."
            size={96}
            accent={mint}
            body={
              "94% finishing cue, exit 0 confirmed\nin date-grouped Activity Log—\nnow close the laptop."
            }
            shot="build-alert"
            shots={[[2.85, "activity-log"]]}
            scale={1.15}
            top={48}
          />
        </Sequence>

        {/* 17. Signature Brand Ending (98 - 104s) */}
        <Sequence
          name="Signature"
          from={98 * fps}
          durationInFrames={6 * fps}
        >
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
      durationInFrames={104 * 24}
    />
    <Composition
      id="Astewrist120"
      component={Film}
      defaultProps={{ narration: true }}
      width={1920}
      height={1080}
      fps={120}
      durationInFrames={104 * 120}
    />
  </>
);
registerRoot(Root);
