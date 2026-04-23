import { NextRequest, NextResponse } from "next/server";
import { generateVideoScript } from "@/lib/claude";
import { GenerateScriptRequest } from "@/lib/types";
import { z } from "zod";

const requestSchema = z.object({
  topic: z.string().min(3).max(500),
  format: z.enum(["shorts", "landscape", "square"]),
  tone: z.enum(["educational", "entertaining", "inspirational", "promotional"]),
  targetAudience: z.string().min(3).max(200),
  durationSeconds: z.number().min(10).max(300),
});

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

    const script = await generateVideoScript(parsed.data as GenerateScriptRequest);
    return NextResponse.json({ script });
  } catch (err) {
    console.error("Script generation failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 500 }
    );
  }
}
