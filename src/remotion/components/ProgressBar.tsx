import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";

interface ProgressBarProps {
  color?: string;
  height?: number;
}

export function ProgressBar({ color = "#ffffff", height = 4 }: ProgressBarProps) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progress = interpolate(frame, [0, durationInFrames], [0, 100]);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height,
        backgroundColor: "rgba(255,255,255,0.2)",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${progress}%`,
          backgroundColor: color,
          transition: "width 0.1s linear",
        }}
      />
    </div>
  );
}
