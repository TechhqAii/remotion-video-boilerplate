import {
  AbsoluteFill,
  Sequence,
  useVideoConfig,
  Audio,
  staticFile,
} from "remotion";
import { VideoScript, Scene } from "@/lib/types";
import { AnimatedText } from "../components/AnimatedText";
import { ProgressBar } from "../components/ProgressBar";
import { SceneTransition } from "../components/SceneTransition";

interface VideoShortProps {
  script: VideoScript;
  showProgressBar?: boolean;
  backgroundMusicFile?: string;
  musicVolume?: number;
}

function SceneComponent({ scene, fps }: { scene: Scene; fps: number }) {
  const durationInFrames = Math.round(scene.durationSeconds * fps);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: scene.backgroundColor,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 24,
      }}
    >
      {/* Subtle gradient overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.3) 100%)",
        }}
      />

      {/* Main text */}
      <AnimatedText
        text={scene.text}
        color={scene.textColor}
        fontSize={72}
        delay={5}
      />

      {/* Visual description hint (small, for context) */}
      <AnimatedText
        text=""
        color={`${scene.textColor}88`}
        fontSize={28}
        delay={15}
      />
    </AbsoluteFill>
  );
}

export function VideoShort({
  script,
  showProgressBar = true,
  backgroundMusicFile,
  musicVolume = 0.15,
}: VideoShortProps) {
  const { fps } = useVideoConfig();

  let currentFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      {backgroundMusicFile && (
        <Audio src={staticFile(backgroundMusicFile)} volume={musicVolume} />
      )}

      {script.scenes.map((scene) => {
        const durationInFrames = Math.round(scene.durationSeconds * fps);
        const from = currentFrame;
        currentFrame += durationInFrames;

        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames}>
            <SceneComponent scene={scene} fps={fps} />
          </Sequence>
        );
      })}

      {/* CTA overlay at the end */}
      <Sequence from={currentFrame - Math.round(fps * 3)} durationInFrames={Math.round(fps * 3)}>
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 120,
          }}
        >
          <AnimatedText
            text={script.callToAction}
            color="#ffffff"
            fontSize={48}
            delay={5}
            style={{
              background: "rgba(0,0,0,0.7)",
              borderRadius: 16,
              padding: "16px 32px",
            }}
          />
        </AbsoluteFill>
      </Sequence>

      {showProgressBar && <ProgressBar color="#ffffff" height={6} />}
    </AbsoluteFill>
  );
}
