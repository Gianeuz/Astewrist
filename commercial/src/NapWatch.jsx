import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

const center = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
const aqua = "#54efd4";
const amber = "#ffbe70";
const deepAmber = "#ff8c2e";
const sleepBlue = "#82c4ff";
const caseMetal =
  "linear-gradient(120deg,#25364b, #dce8fa 7%, #8396aa 14%, #324357 24%, #aab9cc 43%, #eef8ff 50%, #5b6d82 63%, #c0cedb 84%, #1a2839)";

const smooth = (t, a, b) =>
  interpolate(t, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.2, 0.78, 0.15, 1),
  });

// Conceptual smartwatch/wristband synced to the Power Nap wake-up scene (9.0s total).
// Stage 1 gentle double-pulse (3.20, 3.92) -> Stage 2 stronger escalating pulses (4.95, 5.67, 6.50)
// -> Wristband tap (7.40-7.85) -> Confirmed awake (7.65+).
const pulseSpecs = [
  { at: 3.2, dur: 0.14, amp: 5.5, stage: 1 },
  { at: 3.92, dur: 0.14, amp: 6.0, stage: 1 },
  { at: 4.95, dur: 0.19, amp: 8.5, stage: 2 },
  { at: 5.67, dur: 0.19, amp: 9.2, stage: 2 },
  { at: 6.5, dur: 0.19, amp: 10.0, stage: 2 },
];

function WatchFace({ t, awake, stage2, confirmed }) {
  const color = confirmed ? aqua : stage2 ? deepAmber : awake ? amber : sleepBlue;
  const label = confirmed
    ? "Awake"
    : stage2
      ? "Tap to stop"
      : awake
        ? "Wake up"
        : "Power nap";
  const sub = confirmed
    ? "GATT · STOPPED"
    : stage2
      ? "STAGE 2 · STRONG"
      : awake
        ? "STAGE 1 · PULSE"
        : "UNDISTURBED";

  return (
    <div
      style={{
        ...center,
        position: "absolute",
        inset: 20,
        borderRadius: 68,
        overflow: "hidden",
        background:
          "radial-gradient(ellipse at 50% 34%," + color + "28, #040b16 78%)",
        color,
      }}
    >
      <svg viewBox="0 0 260 300" width="100%" height="100%">
        <g transform="translate(130 104)">
          <circle
            r="70"
            fill="none"
            stroke={color}
            strokeOpacity=".18"
            strokeWidth="5"
          />
          <circle
            r="70"
            fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={440}
            strokeDashoffset={440 * (1 - smooth(t, 0.35, 3.15))}
            transform="rotate(-90)"
          />
          {confirmed ? (
            <path
              d="M-34 0 L-9 24 L36 -23"
              fill="none"
              stroke={aqua}
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : awake ? (
            <g stroke={color} strokeWidth="7" strokeLinecap="round" fill="none">
              <circle r="31" cy="3" />
              <path d="M0 -16 V3 L14 12 M-20 29 l-6 9 M20 29 l6 9 M-38 -25 l14 -12 M38 -25 l-14 -12" />
            </g>
          ) : (
            <>
              <path
                d="M4 -36 A38 38 0 1 0 37 16 A38 38 0 0 1 4 -36"
                fill={color}
              />
              <path
                d="M25 -37 Q25 -22 40 -22 Q25 -22 25 -7 Q25 -22 10 -22 Q25 -22 25 -37Z"
                fill="#fff"
              />
            </>
          )}
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          top: 204,
          fontFamily: "Inter",
          fontWeight: 800,
          fontSize: 33,
          color: "#f2f7ff",
          letterSpacing: -1,
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          top: 248,
          fontFamily: "Mono",
          fontWeight: 600,
          fontSize: 13.5,
          letterSpacing: 1.4,
          color,
          opacity: 0.92,
        }}
      >
        {sub}
      </div>
      <div style={{ ...center, position: "absolute", top: 277, gap: 6 }}>
        {[9, 17, 25, 17, 9].map((height, i) => (
          <div
            key={i}
            style={{
              width: 5,
              borderRadius: 6,
              background: color,
              height: confirmed
                ? 5
                : height *
                  (0.72 + 0.28 * Math.sin(t * (stage2 ? 26 : awake ? 18 : 5) - i)),
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function NapWatch() {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const rise = smooth(t, 0.25, 1.05);
  const confirmed = t >= 7.65;
  const awake = t >= pulseSpecs[0].at && !confirmed;
  const stage2 = t >= 4.95 && !confirmed;

  const vibration = pulseSpecs.reduce((x, { at, dur, amp }) => {
    const dt = t - at;
    return (
      x +
      (dt >= 0 && dt <= dur
        ? Math.sin(dt * 2 * Math.PI * 28) * Math.sin((dt * Math.PI) / dur) * amp
        : 0)
    );
  }, 0);

  return (
    <div
      style={{
        position: "absolute",
        left: 515,
        top: 505,
        width: 320,
        height: 360,
        opacity: rise,
        transform:
          "translate(" +
          vibration +
          "px," +
          (1 - rise) * 165 +
          "px) rotate(" +
          (5.5 + (1 - rise) * 10) +
          "deg)",
      }}
    >
      {/* Top & bottom fluoroelastomer strap */}
      <div
        style={{
          position: "absolute",
          inset: "-142px 52px -235px",
          borderRadius: 56,
          background:
            "linear-gradient(90deg,#071222,#344664 7%,#213957 16%,#162c4c 50%,#233957 90%,#0f203d)",
          boxShadow: "inset 0 4px 5px #b9d6ff70, -16px 25px 45px #02081689",
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 87,
              top: 520 + i * 38,
              width: 42,
              height: 15,
              borderRadius: 15,
              background: "#081126",
              boxShadow: "0 2px 1px #6685ac70",
            }}
          />
        ))}
      </div>

      {/* Concentric haptic shockwave rings synced to each buzz */}
      {pulseSpecs.map(({ at, stage }) => {
        const p = smooth(t, at, at + 0.82);
        if (p === 0 || p === 1 || confirmed) return null;
        const ringColor = stage === 2 ? deepAmber : amber;
        return (
          <React.Fragment key={at}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 86,
                border: (stage === 2 ? 6 : 5) + "px solid " + ringColor,
                transform: "scale(" + (1 + p * (stage === 2 ? 0.56 : 0.45)) + ")",
                opacity: (1 - p) * 0.94,
              }}
            />
            {stage === 2 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 86,
                  border: "3px solid " + amber,
                  transform: "scale(" + (1 + p * 0.34) + ")",
                  opacity: (1 - p) * 0.65,
                }}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* Precision knurled digital crown */}
      <div
        style={{
          position: "absolute",
          right: -13,
          top: 92,
          width: 23,
          height: 58,
          borderRadius: 9,
          background:
            "repeating-linear-gradient(#93a7c1 0 2px,#42536c 2px 4px)",
          border: "2px solid #c0d1e5",
        }}
      />

      {/* Metallic watch bezel & glass */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: caseMetal,
          borderRadius: 86,
          boxShadow: "0 14px 6px #132136,0 24px 36px #010a1e95",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 9,
            borderRadius: 77,
            background: "#030915",
            border: "3px solid #0a1422",
            boxShadow: "inset 3px 3px 6px #cddfff99",
          }}
        />
        <WatchFace t={t} awake={awake} stage2={stage2} confirmed={confirmed} />
        <div
          style={{
            position: "absolute",
            inset: 13,
            borderRadius: 76,
            background: "linear-gradient(125deg,#ffffff22,transparent 39%)",
          }}
        />
        {/* Physical finger tap ripple to silence vibration */}
        {t > 7.35 && t < 7.95 && (
          <div
            style={{
              position: "absolute",
              left: 105,
              top: 120,
              width: 112,
              height: 112,
              borderRadius: "50%",
              background: "#9ef9ff70",
              border: "4px solid white",
              transform: "scale(" + smooth(t, 7.35, 7.95) + ")",
              opacity: 1 - smooth(t, 7.55, 7.95),
            }}
          />
        )}
      </div>
    </div>
  );
}
