import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

interface AnimatedTextProps {
  text: string;
  color?: string;
  fontSize?: number;
  delay?: number;
  style?: React.CSSProperties;
}

export function AnimatedText({
  text,
  color = "#ffffff",
  fontSize = 64,
  delay = 0,
  style = {},
}: AnimatedTextProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = interpolate(frame, [delay, delay + 15], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  const scale = spring({
    fps,
    frame: frame - delay,
    config: { damping: 14, stiffness: 200, mass: 0.8 },
  });

  const translateY = interpolate(frame, [delay, delay + 20], [30, 0], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        transform: `scale(${scale}) translateY(${translateY}px)`,
        color,
        fontSize,
        fontWeight: 800,
        fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
        textAlign: "center",
        lineHeight: 1.2,
        letterSpacing: "-0.02em",
        textShadow: "0 2px 20px rgba(0,0,0,0.5)",
        padding: "0 40px",
        ...style,
      }}
    >
      {text}
    </div>
  );
}
