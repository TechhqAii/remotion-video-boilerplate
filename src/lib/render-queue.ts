import { RenderJob, VideoScript, VideoFormat } from "./types";

// In-memory queue — swap for Redis/Bull in production
const jobs = new Map<string, RenderJob>();
let renderingCount = 0;
const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT_RENDERS || "1");

export function createJob(
  script: VideoScript,
  format: VideoFormat,
  compositionId = "VideoShort"
): RenderJob {
  const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const job: RenderJob = {
    id,
    status: "queued",
    compositionId,
    props: script,
    format,
    createdAt: Date.now(),
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): RenderJob | undefined {
  return jobs.get(id);
}

export function getAllJobs(): RenderJob[] {
  return Array.from(jobs.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export function updateJob(id: string, updates: Partial<RenderJob>): void {
  const job = jobs.get(id);
  if (job) {
    jobs.set(id, { ...job, ...updates });
  }
}

export function canStartRender(): boolean {
  return renderingCount < MAX_CONCURRENT;
}

export function incrementRendering(): void {
  renderingCount++;
}

export function decrementRendering(): void {
  renderingCount = Math.max(0, renderingCount - 1);
}

export function getQueueStats() {
  const all = getAllJobs();
  return {
    total: all.length,
    queued: all.filter((j) => j.status === "queued").length,
    rendering: all.filter((j) => j.status === "rendering").length,
    done: all.filter((j) => j.status === "done").length,
    error: all.filter((j) => j.status === "error").length,
  };
}
