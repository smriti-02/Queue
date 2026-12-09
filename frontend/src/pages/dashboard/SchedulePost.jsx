import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { SendIcon, CalendarPlusIcon, Trash2Icon, ZapIcon, SparklesIcon, PaperclipIcon, ImageIcon, FilmIcon } from "lucide-react";
import { api } from "../../lib/api";
import MiniCalendar from "../../components/Dashboard/MiniCalendar";
import MediaDropzone from "../../components/Dashboard/MediaDropzone";
import { PLATFORMS, TONES } from "../../assets/assets";

const PLATFORM_OPTIONS = PLATFORMS.map((p) => ({
  id: p.id,
  label: p.name,
  icon: p.icon,
}));

export default function SchedulePost() {
  const location = useLocation();
  const [content, setContent] = useState(location.state?.prefill || "");
  const [platforms, setPlatforms] = useState(location.state?.prefillPlatforms || ["linkedin"]);
  const [title, setTitle] = useState(location.state?.prefillTitle || "");
  const [mediaUrl, setMediaUrl] = useState(location.state?.prefillMediaUrl || "");
  const [mediaType, setMediaType] = useState("image"); // "image" | "video"
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState("09:00");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const [showAiModal, setShowAiModal] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiTone, setAiTone] = useState("friendly");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSource, setAiSource] = useState("");

  async function handleAiGenerate() {
    if (!aiTopic.trim()) {
      setAiError("Enter a topic first.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    try {
      const targetPlatform = platforms.includes("youtube")
        ? "youtube"
        : platforms[0] || "linkedin";
      const res = await api.post("/ai/generate-post", {
        topic: aiTopic,
        tone: aiTone,
        platform: targetPlatform,
      });

      if (targetPlatform === "youtube") {
        if (res.data.title) setTitle(res.data.title);
        setContent(res.data.description || res.data.content || "");
      } else {
        setContent(res.data.content || "");
      }

      setAiSource(res.data.source || "llm");
      setShowAiModal(false);
      setAiTopic("");
    } catch (err) {
      setAiError(err?.response?.data?.message || "Failed to generate post. Try again.");
    } finally {
      setAiLoading(false);
    }
  }

  const [tab, setTab] = useState("upcoming");
  const [upcoming, setUpcoming] = useState([]);
  const [history, setHistory] = useState([]);
  const [listLoading, setListLoading] = useState(true);

  async function loadLists() {
    setListLoading(true);
    try {
      const [u, h] = await Promise.all([
        api.get("/posts?status=scheduled"),
        api.get("/posts?status=published,failed"),
      ]);
      setUpcoming(u.data.posts);
      setHistory(h.data.posts);
    } catch {
      /* handled by empty state */
    } finally {
      setListLoading(false);
    }
  }

  useEffect(() => {
    loadLists();
  }, []);

  function togglePlatform(id) {
    setPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  async function submitPost(publishNow) {
    if (!content.trim() || platforms.length === 0) {
      setMessage("Add some content and pick at least one platform.");
      return;
    }
    if (platforms.includes("youtube") && !title.trim()) {
      setMessage("YouTube requires a title.");
      return;
    }
    if (platforms.includes("youtube") && !mediaUrl.trim()) {
      setMessage("YouTube requires a public video URL.");
      return;
    }
    if (platforms.includes("instagram") && !mediaUrl.trim()) {
      setMessage("Instagram requires media. Please provide a public image or video URL.");
      return;
    }
    if (platforms.includes("linkedin") && content.length > 3000) {
      setMessage("LinkedIn posts cannot exceed 3000 characters.");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      let scheduledAt;
      if (!publishNow) {
        const [h, m] = time.split(":").map(Number);
        const combined = new Date(date);
        combined.setHours(h, m, 0, 0);
        scheduledAt = combined.toISOString();
      }

      const isVideo = mediaType === "video" || platforms.includes("youtube");
      const trimmedMedia = mediaUrl.trim();
      const payload = {
        content,
        title: platforms.includes("youtube") ? title.trim() : "",
        videoUrl: (isVideo && trimmedMedia) ? trimmedMedia : "",
        mediaUrls: trimmedMedia ? [trimmedMedia] : [],
        platforms,
        scheduledAt,
      };

      await api.post("/posts", payload);
      setMessage(
        publishNow
          ? (platforms.includes("youtube")
              ? "Published! (Note: YouTube may take a few minutes to finish processing your video)"
              : "Published!")
          : "Post scheduled."
      );
      setContent("");
      setTitle("");
      setMediaUrl("");
      loadLists();
    } catch (err) {
      setMessage(err?.response?.data?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deletePost(id) {
    await api.delete(`/posts/${id}`);
    loadLists();
  }

  async function publishNowExisting(id) {
    await api.post(`/posts/${id}/publish-now`);
    loadLists();
  }

  const list = tab === "upcoming" ? upcoming : history;

  return (
    <div>
      <h1 className="font-serif text-3xl text-slate-900">Schedule a post</h1>
      <p className="text-slate-500 mt-1.5">
        Compose once, publish everywhere — right on time.
      </p>

      <div className="grid lg:grid-cols-5 gap-6 mt-8">
        {/* Composer */}
        <div className="lg:col-span-3 rounded-2xl border border-line bg-white p-6 space-y-5">
          {platforms.includes("youtube") && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  YouTube Video Title
                </label>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                  Required for YouTube
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Video Title (e.g. 5 Productivity Hacks for Developers)"
                className="w-full rounded-xl border border-line px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Post Content
              </label>
              <div className="flex items-center gap-2">
                {aiSource && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                    {aiSource === "llm" ? "AI Generated" : "Template Draft"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowAiModal(!showAiModal);
                    setAiError("");
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
                >
                  <SparklesIcon className="size-3.5" />
                  AI Generate
                </button>
              </div>
            </div>

            {showAiModal && (
              <div className="mb-3 p-4 rounded-xl border border-primary/20 bg-primary-light/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <SparklesIcon className="size-3.5 text-primary" /> Generate with AI
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAiModal(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                </div>
                <div>
                  <input
                    type="text"
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Topic (e.g. 5 tips for remote work)"
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAiGenerate();
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1.5">
                    Tone
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {TONES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAiTone(t)}
                        className={`px-2.5 py-1 rounded-full text-xs capitalize border transition-colors ${
                          aiTone === t
                            ? "bg-primary text-white border-primary"
                            : "bg-white border-line text-slate-600 hover:border-primary/40"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {platforms.includes("youtube") && (
                  <p className="text-[11px] text-primary font-medium">
                    ✨ YouTube is selected: Will generate both Title and Description.
                  </p>
                )}
                {aiError && <p className="text-xs text-red-500">{aiError}</p>}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAiModal(false)}
                    className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleAiGenerate}
                    className="inline-flex items-center gap-1.5 bg-primary text-white rounded-full font-medium px-4 py-1.5 text-xs hover:bg-primary-dark disabled:opacity-60"
                  >
                    <SparklesIcon className="size-3" />
                    {aiLoading ? "Generating…" : "Generate & Insert"}
                  </button>
                </div>
              </div>
            )}

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What do you want to share?"
              rows={5}
              className="w-full resize-none rounded-xl border border-line px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {platforms.includes("linkedin") && (
              <div className={`text-xs text-right mt-1 ${content.length > 3000 ? "text-red-500 font-medium" : "text-slate-400"}`}>
                {content.length} / 3000
              </div>
            )}
          </div>

          {/* Unified Media Attachment with Drag-and-Drop & Cloudinary Upload */}
          <MediaDropzone
            mediaUrl={mediaUrl}
            setMediaUrl={setMediaUrl}
            mediaType={mediaType}
            setMediaType={setMediaType}
            isYouTubeSelected={platforms.includes("youtube")}
            platforms={platforms}
          />

          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
              Platforms
            </div>
            <div className="flex flex-wrap gap-2">
              {PLATFORM_OPTIONS.map((p) => {
                const active = platforms.includes(p.id);
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => togglePlatform(p.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-sm border transition-colors ${
                      active
                        ? "bg-primary text-white border-primary"
                        : "border-line text-slate-600 hover:border-primary/40"
                    }`}
                  >
                    <p.icon size={14} />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {message && <p className="text-sm text-primary">{message}</p>}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              disabled={submitting}
              onClick={() => submitPost(false)}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-primary text-white rounded-full font-medium px-6 py-3 text-sm hover:bg-primary-dark disabled:opacity-60"
            >
              <CalendarPlusIcon className="size-4" /> Schedule
            </button>
            <button
              disabled={submitting}
              onClick={() => submitPost(true)}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-white border border-line text-slate-700 rounded-full font-medium px-6 py-3 text-sm hover:border-primary/40 disabled:opacity-60"
            >
              <SendIcon className="size-4" /> Publish now
            </button>
          </div>
        </div>

        {/* Calendar + time */}
        <div className="lg:col-span-2 space-y-4">
          <MiniCalendar selected={date} onSelect={setDate} />
          <div className="rounded-xl border border-line bg-white p-4">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-2">
              Time
            </label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-lg border border-line px-3 py-2 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />

            <p className="text-xs text-slate-400 mt-2">
              Scheduling for{" "}
              <span className="font-mono text-slate-600">
                {date.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}{" "}
                at {time}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Upcoming / History */}
      <div className="mt-10">
        <div className="flex items-center gap-1 border-b border-line mb-4">
          {["upcoming", "history"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              {t === "upcoming" ? "Upcoming" : "Published history"}
            </button>
          ))}
        </div>

        {listLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : list.length === 0 ? (
          <p className="text-sm text-slate-400">
            {tab === "upcoming"
              ? "Nothing scheduled yet."
              : "No posts published yet."}
          </p>
        ) : (
          <div className="space-y-3">
            {list.map((p) => (
              <div
                key={p._id}
                className="flex items-start gap-4 rounded-xl border border-line bg-white p-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 line-clamp-2">
                    {p.content}
                  </p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                    <span className="font-mono">
                      {tab === "upcoming"
                        ? p.scheduledAt &&
                          new Date(p.scheduledAt).toLocaleString()
                        : p.publishedAt &&
                          new Date(p.publishedAt).toLocaleString()}
                    </span>
                    <span>·</span>
                    <div className="flex flex-wrap gap-1">
                      {p.results?.map(r => (
                        <span key={r.platform} className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${r.status === 'failed' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                          {r.platform} {r.status === 'failed' && ' (Failed)'}
                          {r.status === 'published' && r.simulated && ' (Simulated)'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {tab === "upcoming" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => publishNowExisting(p._id)}
                      title="Publish now"
                      className="p-2 rounded-lg border border-line text-slate-500 hover:text-primary hover:border-primary/40"
                    >
                      <ZapIcon className="size-4" />
                    </button>
                    <button
                      onClick={() => deletePost(p._id)}
                      title="Delete"
                      className="p-2 rounded-lg border border-line text-slate-500 hover:text-red-500 hover:border-red-200"
                    >
                      <Trash2Icon className="size-4" />
                    </button>
                  </div>
                )}
                {tab === "history" && p.results?.some(r => r.status === "failed") && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => publishNowExisting(p._id)}
                      title="Retry failed"
                      className="p-2 rounded-lg border border-line text-red-500 hover:bg-red-50"
                    >
                      <ZapIcon className="size-4" /> Retry
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
