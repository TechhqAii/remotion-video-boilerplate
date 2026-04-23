export type VideoFormat = "shorts" | "landscape" | "square";

export interface VideoScript {
  title: string;
  hook: string;
  scenes: Scene[];
  callToAction: string;
  totalDurationSeconds: number;
  hashtags: string[];
}

export interface Scene {
  id: string;
  durationSeconds: number;
  text: string;
  visualDescription: string;
  backgroundColor: string;
  textColor: string;
}

export interface RenderJob {
  id: string;
  status: "queued" | "rendering" | "done" | "error";
  compositionId: string;
  props: VideoScript;
  format: VideoFormat;
  outputPath?: string;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  progress?: number;
}

export interface GenerateScriptRequest {
  topic: string;
  format: VideoFormat;
  tone: "educational" | "entertaining" | "inspirational" | "promotional";
  targetAudience: string;
  durationSeconds: number;
}

export interface RenderRequest {
  script: VideoScript;
  format: VideoFormat;
  compositionId?: string;
}
