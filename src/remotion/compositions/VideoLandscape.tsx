import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { VideoScript, Scene } from "@/lib/types";
import { AnimatedText } from "../components/AnimatedText";
import { ProgressBar } from "../components/ProgressBar";

interface VideoLandscapeProps {
  script: VideoScript;
  showProgressBar?: boolean;
}

function SceneComponent({ scene }: { scene: Scene }) {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: scene.backgroundColor,
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-start",
        flexDirection: "column",
        paddingTop: 120,
        gap: 40,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(135deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.1) 100%)",
        }}
      />
      <AnimatedText
        text={scene.text}
        color={scene.textColor}
        fontSize={96}
        delay={5}
        style={{ maxWidth: "80%" }}
      />
    </AbsoluteFill>
  );
}

export function VideoLandscape({ script, showProgressBar = true }: VideoLandscapeProps) {
  const { fps } = useVideoConfig();
  let currentFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {script.scenes.map((scene) => {
        const durationInFrames = Math.round(scene.durationSeconds * fps);
        const from = currentFrame;
        currentFrame += durationInFrames;

        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames}>
            <SceneComponent scene={scene} />
          </Sequence>
        );
      })}
      {showProgressBar && <ProgressBar color="#ffffff" />}
    </AbsoluteFill>
  );
}
