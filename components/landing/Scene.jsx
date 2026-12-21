import React from "react";

// Silk ribbon: many overlapping strokes blended between two edge curves that
// cross each other, which is what makes the ribbon look folded.
const EDGE_A = [-80, 690, 260, 830, 600, 790, 790, 640, 980, 490, 1180, 60, 1540, 130];
const EDGE_B = [-80, 830, 220, 640, 580, 899, 840, 790, 1100, 681, 1140, 440, 1540, 660];
const STRANDS = 90;
const STOPS = [
  [0, [255, 238, 224]],
  [0.14, [255, 196, 160]],
  [0.3, [255, 226, 208]],
  [0.46, [168, 198, 255]],
  [0.62, [79, 120, 245]],
  [0.78, [23, 54, 201]],
  [0.9, [72, 110, 245]],
  [1, [190, 210, 255]],
];

const mix = (a, b, t) => a + (b - a) * t;

function colour(t) {
  const i = Math.max(1, STOPS.findIndex(([at]) => at >= t));
  const [t0, c0] = STOPS[i - 1];
  const [t1, c1] = STOPS[i];
  const k = (t - t0) / (t1 - t0);
  return `rgb(${c0.map((c, n) => Math.round(mix(c, c1[n], k))).join(" ")})`;
}

const RIBBON = Array.from({ length: STRANDS }, (_, i) => {
  const t = i / (STRANDS - 1);
  const p = EDGE_A.map((a, n) => Math.round(mix(a, EDGE_B[n], t) * 10) / 10);
  return { d: `M${p[0]} ${p[1]}C${p.slice(2).join(" ")}`, stroke: colour(t) };
});

export function Silk({ className = "" }) {
  return (
    <svg
      viewBox="0 0 1440 860"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 w-full ${className}`}
    >
      <g fill="none" strokeWidth="11">
        {RIBBON.map((r, i) => (
          <path key={i} d={r.d} stroke={r.stroke} />
        ))}
      </g>
    </svg>
  );
}
