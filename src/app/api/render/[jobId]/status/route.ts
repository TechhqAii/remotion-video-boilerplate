import { NextRequest, NextResponse } from "next/server";
import { getJob, getAllJobs, getQueueStats } from "@/lib/render-queue";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  if (jobId === "all") {
    return NextResponse.json({
      jobs: getAllJobs(),
      stats: getQueueStats(),
    });
  }

  const job = getJob(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json(job);
}
