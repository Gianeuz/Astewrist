import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

const center = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
const aqua = "#54efd4";
const amber = "#ffbe70";
const caseMetal =
  "linear-gradient(120deg,#25364b, #dce8fa 7%, #8396aa 14%, #324357 24%, #aab9cc 43%, #eef8ff 50%, #5b6d82 63%, #c0cedb 84%, #1a2839)";
const smooth = (t, a, b) =>
  interpolate(t, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.2, 0.78, 0.15, 1),
  });

// A conceptual wearable. The phone beside it is the app running against a mock band.
// The stage-one TIMER_JOB_WAKEUP pattern pulses for 120 ms, rests for 600, then repeats once.
const pulseTimes = [2.9, 3.62, 4.69, 5.41];
function WatchFace({ t, awake, confirmed }) {
  const color = confirmed ? aqua : awake ? amber : "#90cbff";
  return (
    <div
      style={{
        ...center,
        position: "absolute",
        inset: 20,
        borderRadius: 68,
        overflow: "hidden",
        background:
          "radial-gradient(ellipse at 50% 35%," + color + "22, #040b16 78%)",
        color,
      }}
    >
      <svg viewBox="0 0 260 300" width="100%" height="100%">
        <g transform="translate(130 110)">
          <circle
            r="72"
            fill="none"
            stroke={color}
            strokeOpacity=".18"
            strokeWidth="5"
          />
          <circle
            r="72"
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={452}
            strokeDashoffset={452 * (1 - smooth(t, 0.5, 2.9))}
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
            <g stroke={amber} strokeWidth="7" strokeLinecap="round" fill="none">
              <circle r="32" cy="3" />
              <path d="M0 -16 V3 L14 12 M-20 29 l-6 9 M20 29 l6 9 M-38 -25 l14 -12 M38 -25 l-14 -12" />
            </g>
          ) : (
            <>
              <path
                d="M4 -37 A39 39 0 1 0 38 17 A39 39 0 0 1 4 -37"
                fill={color}
              />
              <path
                d="M26 -38 Q26 -23 41 -23 Q26 -23 26 -8 Q26 -23 11 -23 Q26 -23 26 -38Z"
                fill="#fff"
              />
            </>
          )}
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          top: 218,
          fontFamily: "Inter",
          fontWeight: 800,
          fontSize: 35,
          color: "#f2f7ff",
          letterSpacing: -1,
        }}
      >
        {confirmed ? "Awake" : awake ? "Wake up" : "Power nap"}
      </div>
      <div style={{ ...center, position: "absolute", top: 274, gap: 7 }}>
        {[9, 17, 26, 17, 9].map((height, i) => (
          <div
            key={i}
            style={{
              width: 5,
              borderRadius: 6,
              background: color,
              height: confirmed
                ? 5
                : height * (0.75 + 0.25 * Math.sin(t * (awake ? 18 : 5) - i)),
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function NapWatch() {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const rise = smooth(t, 0.3, 1.1);
  const confirmed = t >= 5.85;
  const awake = t >= pulseTimes[0];
  const vibration = pulseTimes.reduce((x, at) => {
    const dt = t - at;
    return (
      x +
      (dt >= 0 && dt <= 0.12
        ? Math.sin(dt * 2 * Math.PI * 25) * Math.sin((dt * Math.PI) / 0.12) * 6
        : 0)
    );
  }, 0);
  return (
    <div
      style={{
        position: "absolute",
        left: 495,
        top: 521,
        width: 320,
        height: 360,
        opacity: rise,
        transform:
          "translate(" +
          vibration +
          "px," +
          (1 - rise) * 165 +
          "px) rotate(" +
          (6 + (1 - rise) * 10) +
          "deg)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-138px 52px -235px",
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
              top: 517 + i * 38,
              width: 42,
              height: 15,
              borderRadius: 15,
              background: "#081126",
              boxShadow: "0 2px 1px #6685ac70",
            }}
          />
        ))}
      </div>
      {pulseTimes.map((at) => {
        const p = smooth(t, at, at + 0.78);
        if (p === 0 || p === 1 || confirmed) return null;
        return (
          <div
            key={at}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 86,
              border: "5px solid " + amber,
              transform: "scale(" + (1 + p * 0.48) + ")",
              opacity: (1 - p) * 0.93,
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          right: -13,
          top: 92,
          width: 23,
          height: 56,
          borderRadius: 9,
          background:
            "repeating-linear-gradient(#93a7c1 0 2px,#42536c 2px 4px)",
          border: "2px solid #c0d1e5",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: caseMetal,
          borderRadius: 86,
          boxShadow: "0 14px 6px #132136,0 22px 30px #010a1e90",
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
        <WatchFace t={t} awake={awake} confirmed={confirmed} />
        <div
          style={{
            position: "absolute",
            inset: 13,
            borderRadius: 76,
            background: "linear-gradient(125deg,#ffffff1d,transparent 39%)",
          }}
        />
        {t > 5.52 && t < 6.1 && (
          <div
            style={{
              position: "absolute",
              left: 103,
              top: 118,
              width: 110,
              height: 110,
              borderRadius: "50%",
              background: "#d6f6ff70",
              border: "4px solid white",
              transform: "scale(" + smooth(t, 5.52, 6.1) + ")",
              opacity: 1 - smooth(t, 5.72, 6.1),
            }}
          />
        )}
      </div>
    </div>
  );
}
