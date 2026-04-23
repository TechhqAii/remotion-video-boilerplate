"use client";

import { useState, useEffect } from "react";
import { VideoScript, VideoFormat, RenderJob, GenerateScriptRequest } from "@/lib/types";

const TONES = ["educational", "entertaining", "inspirational", "promotional"] as const;
const FORMATS = [
  { value: "shorts", label: "Vertical Short (9:16)", desc: "TikTok, Reels, Shorts" },
  { value: "landscape", label: "Landscape (16:9)", desc: "YouTube, X/Twitter" },
  { value: "square", label: "Square (1:1)", desc: "Instagram Feed" },
] as const;

export default function Home() {
  const [form, setForm] = useState<GenerateScriptRequest>({
    topic: "",
    format: "shorts",
    tone: "educational",
    targetAudience: "developers and creators",
    durationSeconds: 30,
  });

  const [script, setScript] = useState<VideoScript | null>(null);
  const [jobs, setJobs] = useState<RenderJob[]>([]);
  const [generating, setGenerating] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"generate" | "queue">("generate");

  useEffect(() => {
    const poll = setInterval(fetchJobs, 3000);
    fetchJobs();
    return () => clearInterval(poll);
  }, []);

  async function fetchJobs() {
    try {
      const res = await fetch("/api/render/all/status");
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs || []);
      }
    } catch {}
  }

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    setScript(null);

    try {
      const res = await fetch("/api/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setScript(data.script);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setGenerating(false);
    }
  }

  async function handleRender() {
    if (!script) return;
    setRendering(true);
    setError(null);

    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script, format: form.format }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Render failed");
      setActiveTab("queue");
      fetchJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Render failed");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Video Studio</h1>
            <p className="text-xs text-gray-500 mt-0.5">Claude AI + Remotion</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("generate")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "generate"
                  ? "bg-violet-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              Generate
            </button>
            <button
              onClick={() => setActiveTab("queue")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors relative ${
                activeTab === "queue"
                  ? "bg-violet-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              Queue
              {jobs.filter((j) => j.status === "rendering").length > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse-glow" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-900/30 border border-red-700/50 rounded-xl text-red-300 text-sm">
            {error}
          </div>
        )}

        {activeTab === "generate" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-white mb-4">Script Generator</h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Topic</label>
                <textarea
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  placeholder="What's your video about? Be specific for better results."
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {FORMATS.map((f) => (
                    <button
                      key={f.value}
                      onClick={() => setForm({ ...form, format: f.value as VideoFormat })}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        form.format === f.value
                          ? "border-violet-500 bg-violet-500/10 text-white"
                          : "border-gray-700 hover:border-gray-600 text-gray-400"
                      }`}
                    >
                      <div className="text-xs font-medium">{f.label}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{f.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Tone</label>
                  <select
                    value={form.tone}
                    onChange={(e) => setForm({ ...form, tone: e.target.value as typeof form.tone })}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500"
                  >
                    {TONES.map((t) => (
                      <option key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Duration (s)</label>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={form.durationSeconds}
                    onChange={(e) => setForm({ ...form, durationSeconds: parseInt(e.target.value) })}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Target Audience</label>
                <input
                  type="text"
                  value={form.targetAudience}
                  onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                  placeholder="e.g. indie hackers, developers, marketers"
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-violet-500"
                />
              </div>

              <button
                onClick={handleGenerate}
                disabled={generating || !form.topic.trim()}
                className="w-full py-3 bg-violet-600 hover:bg-violet-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-xl transition-colors text-sm"
              >
                {generating ? "Generating script..." : "Generate Script"}
              </button>
            </div>

            {/* Script Preview */}
            <div>
              {script ? (
                <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-white">{script.title}</h3>
                      <p className="text-sm text-violet-400 mt-1">"{script.hook}"</p>
                    </div>
                    <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-lg whitespace-nowrap">
                      {script.totalDurationSeconds}s
                    </span>
                  </div>

                  <div className="space-y-2">
                    {script.scenes.map((scene, i) => (
                      <div
                        key={scene.id}
                        className="flex gap-3 p-3 rounded-xl"
                        style={{ backgroundColor: scene.backgroundColor + "33" }}
                      >
                        <div
                          className="w-1 rounded-full flex-shrink-0"
                          style={{ backgroundColor: scene.backgroundColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-gray-400">Scene {i + 1}</span>
                            <span className="text-xs text-gray-600">{scene.durationSeconds}s</span>
                          </div>
                          <p className="text-sm text-white">{scene.text}</p>
                          <p className="text-xs text-gray-500 mt-1">{scene.visualDescription}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-gray-800">
                    <p className="text-xs text-gray-400 mb-1">Call to action</p>
                    <p className="text-sm text-white">{script.callToAction}</p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {script.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-md"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={handleRender}
                    disabled={rendering}
                    className="w-full py-3 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium rounded-xl transition-colors text-sm"
                  >
                    {rendering ? "Queuing render..." : "Render Video"}
                  </button>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-600 border border-dashed border-gray-800 rounded-2xl min-h-80">
                  <div className="text-center">
                    <div className="text-4xl mb-3">🎬</div>
                    <p className="text-sm">Script will appear here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "queue" && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-6">Render Queue</h2>
            {jobs.length === 0 ? (
              <div className="text-center py-20 text-gray-600 border border-dashed border-gray-800 rounded-2xl">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-sm">No render jobs yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center gap-4"
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        job.status === "done"
                          ? "bg-green-400"
                          : job.status === "rendering"
                          ? "bg-blue-400 animate-pulse-glow"
                          : job.status === "error"
                          ? "bg-red-400"
                          : "bg-gray-600"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white truncate">
                          {job.props.title}
                        </span>
                        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                          {job.format}
                        </span>
                        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded capitalize">
                          {job.status}
                        </span>
                      </div>
                      {job.status === "rendering" && job.progress !== undefined && (
                        <div className="mt-2 h-1 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 transition-all duration-500"
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                      )}
                      {job.error && (
                        <p className="text-xs text-red-400 mt-1">{job.error}</p>
                      )}
                    </div>
                    {job.status === "done" && job.outputPath && (
                      <a
                        href={job.outputPath}
                        download
                        className="flex-shrink-0 px-3 py-1.5 bg-green-600/20 hover:bg-green-600/30 text-green-400 text-xs rounded-lg transition-colors"
                      >
                        Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
