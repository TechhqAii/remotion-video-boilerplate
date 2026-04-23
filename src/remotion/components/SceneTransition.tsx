import { useCurrentFrame, interpolate } from "remotion";

interface SceneTransitionProps {
  children: React.ReactNode;
  startFrame: number;
  endFrame: number;
  fadeInDuration?: number;
  fadeOutDuration?: number;
}

export function SceneTransition({
  children,
  startFrame,
  endFrame,
  fadeInDuration = 10,
  fadeOutDuration = 10,
}: SceneTransitionProps) {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [
      startFrame,
      startFrame + fadeInDuration,
      endFrame - fadeOutDuration,
      endFrame,
    ],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div style={{ opacity, width: "100%", height: "100%", position: "absolute" }}>
      {children}
    </div>
  );
}
