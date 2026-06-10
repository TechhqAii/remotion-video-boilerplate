# Remotion Video Boilerplate

> Production-ready Next.js + Remotion template with Claude AI script generation. Ship programmatic video tools in hours, not weeks.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![Remotion](https://img.shields.io/badge/Remotion-4.0-blue?logo=remotion)
![Claude](https://img.shields.io/badge/Claude-Opus%204-blueviolet?logo=anthropic)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)

## What's included

- **Claude AI script generation** — structured JSON scripts from a topic + tone via `claude-opus-4-5`
- **3 Remotion compositions** — Vertical Short (9:16), Landscape (16:9), Square (1:1)
- **Render queue** — async job management with progress tracking
- **Next.js 15 App Router API** — clean REST endpoints for generate + render
- **Dashboard UI** — generate scripts and monitor renders from the browser
- **Vercel-ready** — one-click deploy with edge-compatible config

## Quick start

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/remotion-video-boilerplate.git
cd remotion-video-boilerplate

# 2. Install
npm install

# 3. Configure
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env

# 4. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API

### Generate a script

```bash
POST /api/generate-script
Content-Type: application/json

{
  "topic": "How to use React hooks",
  "format": "shorts",           # shorts | landscape | square
  "tone": "educational",        # educational | entertaining | inspirational | promotional
  "targetAudience": "developers",
  "durationSeconds": 30
}
```

Response:
```json
{
  "script": {
    "title": "React Hooks in 30 Seconds",
    "hook": "You're using React wrong.",
    "scenes": [...],
    "callToAction": "Follow for daily dev tips",
    "totalDurationSeconds": 30,
    "hashtags": ["react", "webdev", "javascript"]
  }
}
```

### Render a video

```bash
POST /api/render
Content-Type: application/json

{
  "script": { ... },    # VideoScript from /api/generate-script
  "format": "shorts"
}
```

Response: `{ "jobId": "job-xxx", "status": "queued" }`

### Check render status

```bash
GET /api/render/{jobId}/status
GET /api/render/all/status       # all jobs + queue stats
```

## Remotion compositions

| Composition ID | Dimensions | Use case |
|---|---|---|
| `VideoShort` | 1080x1920 | TikTok, Instagram Reels, YouTube Shorts |
| `VideoLandscape` | 1920x1080 | YouTube, X/Twitter |
| `VideoSquare` | 1080x1080 | Instagram Feed |

Preview in Remotion Studio:
```bash
npm run remotion:preview
```

## Customizing compositions

Edit `src/remotion/compositions/VideoShort.tsx` to change how scenes are rendered. The `SceneComponent` receives the scene object and renders it. Add fonts, images, audio, or animations using standard Remotion APIs.

## Adding background music

Place audio files in `public/audio/` and pass the filename to the composition:

```tsx
<VideoShort
  script={script}
  backgroundMusicFile="audio/background.mp3"
  musicVolume={0.2}
/>
```

## Deploying to Vercel

```bash
vercel deploy
```

Add your `ANTHROPIC_API_KEY` as an environment variable in the Vercel dashboard.

**Note:** Remotion rendering is CPU-intensive. For production at scale, consider running the renderer on a separate server (AWS EC2, Fly.io, Railway) and storing outputs in S3/R2.

## Production checklist

- [ ] Swap in-memory render queue for Redis + Bull
- [ ] Store rendered videos in S3/R2/Cloudflare R2
- [ ] Add authentication to API routes
- [ ] Set up a dedicated render server (not Vercel functions)
- [ ] Add rate limiting per user
- [ ] Monitor costs (Claude API usage)

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Claude API key from console.anthropic.com |
| `RENDER_OUTPUT_DIR` | No | Output dir for MP4s (default: `public/renders`) |
| `MAX_CONCURRENT_RENDERS` | No | Parallel render limit (default: `1`) |

## Tech stack

- **Framework**: Next.js 15 (App Router)
- **Video rendering**: Remotion 4
- **AI**: Claude claude-opus-4-5 via `@anthropic-ai/sdk`
- **Language**: TypeScript 5.8
- **Styling**: Tailwind CSS v4
- **Validation**: Zod

## Bonus: CSUN dual-view logo → STL/OBJ generator

A standalone 3D-print generator inspired by the 1975 tube-letter sculpture at
California State University, Northridge: four organic tube letters that read
**csun** from the front and, because each letter is sheared diagonally through
depth, read **csun** again from the side, 90° around.

- **Web viewer / exporter**: run `npm run dev` and open
  [http://localhost:3000/csun-3d/index.html](http://localhost:3000/csun-3d/index.html)
  (or serve the folder statically: `npx serve public/csun-3d`). Orbit the model,
  tune letter height, tube thickness, spacing, wobble and base, then download
  **STL** or **OBJ**.
- **CLI**: `node scripts/generate-csun-stl.mjs` writes `out/csun-logo.stl` and
  `out/csun-logo.obj` with default settings, verifies every shell is
  watertight, and prints ASCII silhouettes of both reading directions.

Exports are in millimetres, Z-up, sitting flat on the build plate — drop them
straight into Bambu Studio. Default footprint ≈ 210 × 203 mm (fits X1/P1/A1
beds; scale down ~70% in the slicer for an A1 mini). Print flat on the base
plank with tree supports for the tube overhangs.

## License

MIT — use it for anything.

---

Built on top of [Remotion](https://remotion.dev) and [Anthropic Claude](https://anthropic.com).
