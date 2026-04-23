import Anthropic from "@anthropic-ai/sdk";
import { GenerateScriptRequest, VideoScript } from "./types";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const FORMAT_SPECS = {
  shorts: { width: 1080, height: 1920, name: "Vertical Short (9:16)" },
  landscape: { width: 1920, height: 1080, name: "Landscape (16:9)" },
  square: { width: 1080, height: 1080, name: "Square (1:1)" },
};

export async function generateVideoScript(
  request: GenerateScriptRequest
): Promise<VideoScript> {
  const formatSpec = FORMAT_SPECS[request.format];

  const prompt = `You are an expert video scriptwriter for social media content. Create a compelling video script for the following:

Topic: ${request.topic}
Format: ${formatSpec.name}
Tone: ${request.tone}
Target Audience: ${request.targetAudience}
Duration: ${request.durationSeconds} seconds

Generate a structured script with distinct scenes optimized for ${formatSpec.name} format.

Respond with ONLY valid JSON matching this exact schema:
{
  "title": "string (max 60 chars)",
  "hook": "string (opening line, max 15 words — must grab attention instantly)",
  "scenes": [
    {
      "id": "scene-1",
      "durationSeconds": number,
      "text": "string (text shown on screen)",
      "visualDescription": "string (describe what should be shown visually)",
      "backgroundColor": "string (hex color like #1a1a2e)",
      "textColor": "string (hex color like #ffffff)"
    }
  ],
  "callToAction": "string (max 20 words)",
  "totalDurationSeconds": number,
  "hashtags": ["array", "of", "relevant", "hashtags", "without", "hash"]
}

Rules:
- Scene durations must sum to totalDurationSeconds (equal to ${request.durationSeconds})
- Use 3-6 scenes for best pacing
- Make the hook punchy and platform-native
- Choose contrasting, visually appealing colors per scene
- Keep on-screen text short (max 10 words per scene for shorts format)`;

  const message = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  // Strip markdown code fences if present
  const jsonText = content.text
    .replace(/^```json\s*/m, "")
    .replace(/^```\s*/m, "")
    .replace(/```\s*$/m, "")
    .trim();

  try {
    const script = JSON.parse(jsonText) as VideoScript;
    return script;
  } catch {
    throw new Error(`Failed to parse Claude response as JSON: ${content.text.slice(0, 200)}`);
  }
}

export async function* generateVideoScriptStream(
  request: GenerateScriptRequest
): AsyncGenerator<string> {
  const formatSpec = FORMAT_SPECS[request.format];

  const stream = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 2048,
    stream: true,
    messages: [
      {
        role: "user",
        content: `Create a ${request.durationSeconds}-second video script about "${request.topic}" in ${formatSpec.name} format. Tone: ${request.tone}. Audience: ${request.targetAudience}. Return valid JSON only.`,
      },
    ],
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}
