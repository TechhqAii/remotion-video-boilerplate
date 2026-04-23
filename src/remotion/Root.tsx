import { Composition } from "remotion";
import { VideoShort } from "./compositions/VideoShort";
import { VideoLandscape } from "./compositions/VideoLandscape";
import { VideoScript } from "@/lib/types";

const DEFAULT_SCRIPT: VideoScript = {
  title: "Preview Script",
  hook: "This is your hook",
  scenes: [
    {
      id: "scene-1",
      durationSeconds: 3,
      text: "Scene 1",
      visualDescription: "Opening scene",
      backgroundColor: "#1a1a2e",
      textColor: "#ffffff",
    },
    {
      id: "scene-2",
      durationSeconds: 3,
      text: "Scene 2",
      visualDescription: "Middle scene",
      backgroundColor: "#16213e",
      textColor: "#e94560",
    },
    {
      id: "scene-3",
      durationSeconds: 4,
      text: "Scene 3",
      visualDescription: "Closing scene",
      backgroundColor: "#0f3460",
      textColor: "#ffffff",
    },
  ],
  callToAction: "Follow for more",
  totalDurationSeconds: 10,
  hashtags: ["video", "content"],
};

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="VideoShort"
        component={VideoShort}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ script: DEFAULT_SCRIPT }}
      />
      <Composition
        id="VideoLandscape"
        component={VideoLandscape}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ script: DEFAULT_SCRIPT }}
      />
      <Composition
        id="VideoSquare"
        component={VideoShort}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1080}
        defaultProps={{ script: DEFAULT_SCRIPT }}
      />
    </>
  );
}
