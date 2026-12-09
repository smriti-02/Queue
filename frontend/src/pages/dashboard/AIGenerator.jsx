import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SparklesIcon, CopyIcon, CalendarPlusIcon, CheckIcon } from "lucide-react";
import { api } from "../../lib/api";
import { PLATFORMS, TONES } from "../../assets/assets";

export default function AIGenerator() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("friendly");
  const [platform, setPlatform] = useState("linkedin");
  const [result, setResult] = useState("");
  const [ytTitle, setYtTitle] = useState("");
  const [ytDescription, setYtDescription] = useState("");
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    if (!topic.trim()) {
      setError("Tell it what to write about first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/ai/generate-post", {
        topic,
        tone,
        platform,
      });
      if (platform === "youtube") {
        setYtTitle(res.data.title || "");
        setYtDescription(res.data.description || res.data.content || "");
        setResult(res.data.description || res.data.content || "");
      } else {
        setResult(res.data.content);
      }
      setSource(res.data.source);
    } catch {
      setError("Couldn't generate a post right now — try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy(text, type = "caption") {
    if (!text) return;
    navigator.clipboard.writeText(text);
    if (type === "title") {
      setCopiedTitle(true);
      setTimeout(() => setCopiedTitle(false), 2000);
    } else if (type === "desc") {
      setCopiedDesc(true);
      setTimeout(() => setCopiedDesc(false), 2000);
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function useInPost() {
    if (platform === "youtube") {
      navigate("/dashboard/schedule", {
        state: {
          prefill: ytDescription || result,
          prefillTitle: ytTitle,
          prefillPlatforms: ["youtube"],
        },
      });
    } else {
      navigate("/dashboard/schedule", {
        state: {
          prefill: result,
          prefillPlatforms: [platform],
        },
      });
    }
  }

  return (
    <div>
      <h1 className="font-serif text-3xl text-slate-900">AI Post Generator</h1>
      <p className="text-slate-500 mt-1.5">
        Describe what you want to say — Queue writes the post.
      </p>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <div className="rounded-2xl border border-line bg-white p-6 space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-2">
              Topic
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Launching our new pricing plans"
              rows={3}
              className="w-full resize-none rounded-xl border border-line px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-2">
              Tone
            </label>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`px-3.5 py-1.5 rounded-full text-sm capitalize border transition-colors ${
                    tone === t
                      ? "bg-primary text-white border-primary"
                      : "border-line text-slate-600 hover:border-primary/40"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-2">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value);
                setResult("");
                setYtTitle("");
                setYtDescription("");
                setSource("");
              }}
              className="w-full rounded-xl border border-line px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            onClick={generate}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 bg-primary text-white rounded-full font-medium px-6 py-3 text-sm hover:bg-primary-dark disabled:opacity-60 w-full"
          >
            <SparklesIcon className="size-4" />{" "}
            {loading
              ? "Generating…"
              : platform === "youtube"
              ? "Generate Title & Description"
              : "Generate post"}
          </button>
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-lg text-slate-900">Result</h2>
            {source && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                {source === "llm" ? "AI generated" : "Template draft"}
              </span>
            )}
          </div>

          {platform === "youtube" ? (
            ytTitle || ytDescription ? (
              <div className="flex-1 flex flex-col space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                      Video Title
                    </label>
                    <button
                      onClick={() => handleCopy(ytTitle, "title")}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-primary transition-colors"
                    >
                      {copiedTitle ? (
                        <CheckIcon className="size-3.5 text-green-600" />
                      ) : (
                        <CopyIcon className="size-3.5" />
                      )}
                      <span>{copiedTitle ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <div className="rounded-xl bg-primary-light/40 border border-primary/10 p-3.5 text-sm font-medium text-slate-800">
                    {ytTitle}
                  </div>
                </div>

                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                      Video Description
                    </label>
                    <button
                      onClick={() => handleCopy(ytDescription, "desc")}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-primary transition-colors"
                    >
                      {copiedDesc ? (
                        <CheckIcon className="size-3.5 text-green-600" />
                      ) : (
                        <CopyIcon className="size-3.5" />
                      )}
                      <span>{copiedDesc ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <div className="flex-1 rounded-xl bg-primary-light/40 border border-primary/10 p-4 text-sm text-slate-700 whitespace-pre-wrap max-h-72 overflow-y-auto">
                    {ytDescription}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={useInPost}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-white px-4 py-2.5 text-sm font-medium hover:bg-primary-dark transition-colors"
                  >
                    <CalendarPlusIcon className="size-4" /> Use in post
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Your generated YouTube title and description will appear here.
              </p>
            )
          ) : result ? (
            <>
              <div className="flex-1 rounded-xl bg-primary-light/40 border border-primary/10 p-4 text-sm text-slate-700 whitespace-pre-wrap">
                {result}
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => handleCopy(result, "caption")}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-medium text-slate-600 hover:border-primary/40"
                >
                  {copied ? (
                    <CheckIcon className="size-4 text-green-600" />
                  ) : (
                    <CopyIcon className="size-4" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  onClick={useInPost}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary text-white px-4 py-2.5 text-sm font-medium hover:bg-primary-dark"
                >
                  <CalendarPlusIcon className="size-4" /> Use in post
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400">
              Your generated caption will appear here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
