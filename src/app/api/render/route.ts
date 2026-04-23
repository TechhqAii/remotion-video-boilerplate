import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { createJob, updateJob, canStartRender, incrementRendering, decrementRendering } from "@/lib/render-queue";
import { VideoScript, VideoFormat } from "@/lib/types";
import { z } from "zod";

const requestSchema = z.object({
  script: z.object({
    title: z.string(),
    hook: z.string(),
    scenes: z.array(z.object({
      id: z.string(),
      durationSeconds: z.number(),
      text: z.string(),
      visualDescription: z.string(),
      backgroundColor: z.string(),
      textColor: z.string(),
    })),
    callToAction: z.string(),
    totalDurationSeconds: z.number(),
    hashtags: z.array(z.string()),
  }),
  format: z.enum(["shorts", "landscape", "square"]),
  compositionId: z.string().optional(),
});

const COMPOSITION_MAP: Record<VideoFormat, string> = {
  shorts: "VideoShort",
  landscape: "VideoLandscape",
  square: "VideoSquare",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { script, format, compositionId } = parsed.data;
    const resolvedCompositionId = compositionId || COMPOSITION_MAP[format as VideoFormat];

    const job = createJob(script as VideoScript, format as VideoFormat, resolvedCompositionId);

    // Start render asynchronously
    if (canStartRender()) {
      startRender(job.id, script as VideoScript, format as VideoFormat, resolvedCompositionId).catch(
        (err) => {
          console.error(`Render job ${job.id} failed:`, err);
          updateJob(job.id, {
            status: "error",
            error: err instanceof Error ? err.message : String(err),
          });
          decrementRendering();
        }
      );
    }

    return NextResponse.json({ jobId: job.id, status: job.status });
  } catch (err) {
    console.error("Render request failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Render failed" },
      { status: 500 }
    );
  }
}

async function startRender(
  jobId: string,
  script: VideoScript,
  format: VideoFormat,
  compositionId: string
) {
  // Dynamic import to avoid issues during build
  const { bundle } = await import("@remotion/bundler");
  const { renderMedia, selectComposition } = await import("@remotion/renderer");

  incrementRendering();
  updateJob(jobId, { status: "rendering", startedAt: Date.now() });

  const outputDir = path.resolve(
    process.cwd(),
    process.env.RENDER_OUTPUT_DIR || "public/renders"
  );
  await fs.mkdir(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, `${jobId}.mp4`);
  const entryPoint = path.resolve(process.cwd(), "src/remotion/Root.tsx");

  const bundled = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const composition = await selectComposition({
    serveUrl: bundled,
    id: compositionId,
    inputProps: { script },
  });

  await renderMedia({
    composition,
    serveUrl: bundled,
    codec: "h264",
    outputLocation: outputPath,
    inputProps: { script },
    onProgress: ({ progress }) => {
      updateJob(jobId, { progress: Math.round(progress * 100) });
    },
  });

  updateJob(jobId, {
    status: "done",
    outputPath: `/renders/${jobId}.mp4`,
    completedAt: Date.now(),
    progress: 100,
  });

  decrementRendering();
}
