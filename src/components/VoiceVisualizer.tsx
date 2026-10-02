/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from "react";

interface VoiceVisualizerProps {
  state: "idle" | "listening" | "speaking" | "processing";
}

export default function VoiceVisualizer({ state }: VoiceVisualizerProps) {
  const [bars, setBars] = useState<number[]>(Array(28).fill(8));
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    let tick = 0;
    const updateWaves = () => {
      tick += 1;
      setBars(prev =>
        prev.map((_, i) => {
          let base = 6, variance = 3, speed = 0.04;
          if (state === "listening")  { base = 14; variance = 22; speed = 0.25; }
          else if (state === "speaking")  { base = 22; variance = 32; speed = 0.35; }
          else if (state === "processing"){ base = 10; variance = 10; speed = 0.09; }
          const factor = Math.sin(tick * speed + i * 0.4) * variance;
          return Math.max(3, base + factor);
        })
      );
      animationRef.current = requestAnimationFrame(updateWaves);
    };
    animationRef.current = requestAnimationFrame(updateWaves);
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [state]);

  // Bar color per state — using the cream/purple/lime palette
  const barColor =
    state === "listening"   ? "#C8F04D"
    : state === "speaking"  ? "#7C53E8"
    : state === "processing"? "#9B72F5"
    : "#D4D4CC";

  const stateLabels = {
    idle:       "System Idle",
    listening:  "Listening…",
    speaking:   "AI Speaking…",
    processing: "Processing…",
  };

  const dotColor =
    state === "listening"   ? "#C8F04D"
    : state === "speaking"  ? "#7C53E8"
    : state === "processing"? "#9B72F5"
    : "#C8C8C0";

  return (
    <div className="flex flex-col items-center justify-center py-3 px-4 rounded-2xl" style={{ background: "#F5F5EF" }}>
      {/* State label */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ background: dotColor }}
        />
        <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#9394A0" }}>
          {stateLabels[state]}
        </span>
      </div>

      {/* Waveform bars */}
      <div className="h-16 flex items-center justify-center gap-0.5 w-full max-w-xs">
        {bars.map((height, i) => (
          <div
            key={i}
            className="rounded-full transition-all duration-75"
            style={{
              width: "3px",
              height: `${height}px`,
              background: barColor,
              opacity: state === "idle" ? 0.35 : 0.85,
            }}
          />
        ))}
      </div>

      {state === "listening" && (
        <p className="mt-2 text-[11px] font-medium" style={{ color: "#C8F04D" }}>
          Speak clearly — pause when finished
        </p>
      )}
    </div>
  );
}
