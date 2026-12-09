import { useState, useRef } from "react";
import axios from "axios";
import {
  UploadCloudIcon,
  ImageIcon,
  FilmIcon,
  XIcon,
  AlertCircleIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  Loader2Icon,
} from "lucide-react";
import { api } from "../../lib/api";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

export default function MediaDropzone({
  mediaUrl,
  setMediaUrl,
  mediaType,
  setMediaType,
  isYouTubeSelected,
  platforms = [],
}) {
  const [mode, setMode] = useState(mediaUrl && !mediaUrl.includes("cloudinary.com") ? "url" : "upload");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  function validateFile(file) {
    if (!file) return false;

    const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|avi|m4v)$/i.test(file.name);
    const isImage = file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.name);

    if (isYouTubeSelected && !isVideo) {
      setError("YouTube requires a video file. Please upload an MP4, MOV, or WEBM video.");
      return false;
    }

    if (!isVideo && !isImage) {
      setError("Unsupported file format. Please upload JPG, PNG, WEBP, GIF, or MP4/MOV/WEBM.");
      return false;
    }

    if (isImage && file.size > MAX_IMAGE_SIZE) {
      setError(
        `Image is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max allowed image size is 10MB.`
      );
      return false;
    }

    if (isVideo && file.size > MAX_VIDEO_SIZE) {
      setError(
        `Video is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max allowed video size is 100MB.`
      );
      return false;
    }

    return true;
  }

  async function handleFileUpload(file) {
    if (!validateFile(file)) return;

    setError("");
    setUploading(true);
    setProgress(5);

    try {
      // 1. Ask backend for short-lived upload signature
      const sigRes = await api.get("/upload/signature");
      const { signature, timestamp, folder, apiKey, cloudName } = sigRes.data;

      const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|avi|m4v)$/i.test(file.name);
      const resourceType = isVideo ? "video" : "image";

      // 2. Build form data for direct browser-to-Cloudinary upload
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", timestamp);
      formData.append("signature", signature);
      formData.append("folder", folder);

      const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

      // 3. Direct upload to Cloudinary with real progress tracking
      const uploadRes = await axios.post(uploadUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setProgress(Math.max(5, Math.min(99, percent)));
          }
        },
      });

      const secureUrl = uploadRes.data.secure_url;
      setMediaUrl(secureUrl);
      setMediaType(resourceType);
      setProgress(100);
    } catch (err) {
      const serverMessage = err.response?.data?.message || err.response?.data?.error?.message;
      if (serverMessage) {
        setError(serverMessage);
      } else {
        setError("Upload failed. If Cloudinary isn't configured, use the 'Paste URL' tab below.");
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }

  function handleFileSelect(e) {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  }

  function removeMedia() {
    setMediaUrl("");
    setError("");
    setProgress(0);
  }

  const isVideo =
    mediaType === "video" ||
    isYouTubeSelected ||
    /\.(mp4|mov|webm|avi|m4v)(\?.*)?$/i.test(mediaUrl);

  return (
    <div className="rounded-xl border border-line p-4 bg-slate-50/50 space-y-3">
      {/* Header with Mode Switch */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          {isVideo ? (
            <FilmIcon className="size-4 text-primary" />
          ) : (
            <ImageIcon className="size-4 text-primary" />
          )}
          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            Media Attachment
          </span>
          {isYouTubeSelected ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
              Video Required (YouTube)
            </span>
          ) : platforms.includes("instagram") ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
              Media Required (Instagram)
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Optional (LinkedIn, Facebook)
            </span>
          )}
        </div>

        {/* Mode selector: Upload vs Paste URL */}
        <div className="flex items-center bg-white rounded-lg border border-line p-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("upload");
              setError("");
            }}
            className={`px-3 py-1 rounded-md transition-colors ${
              mode === "upload"
                ? "bg-primary text-white font-medium"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("url");
              setError("");
            }}
            className={`px-3 py-1 rounded-md transition-colors ${
              mode === "url"
                ? "bg-primary text-white font-medium"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Paste URL
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {mediaUrl ? (
        /* Preview Card when media is attached */
        <div className="rounded-xl border border-line bg-white p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <CheckCircle2Icon className="size-4 text-green-600 shrink-0" />
              <span className="truncate max-w-[280px] sm:max-w-md">
                {mediaUrl.split("/").pop()}
              </span>
            </div>
            <button
              type="button"
              onClick={removeMedia}
              className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
              title="Remove media"
            >
              <XIcon className="size-4" />
              <span>Remove</span>
            </button>
          </div>

          <div className="rounded-lg overflow-hidden bg-slate-900/5 flex items-center justify-center max-h-56">
            {isVideo ? (
              <video
                src={mediaUrl}
                controls
                className="w-full max-h-56 rounded-lg object-contain bg-black"
              />
            ) : (
              <img
                src={mediaUrl}
                alt="Uploaded media preview"
                className="w-full max-h-56 object-contain rounded-lg"
              />
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-line/60">
            <span className="capitalize font-mono">
              Type: {isVideo ? "Video" : "Image"}
            </span>
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Open link <ExternalLinkIcon className="size-3" />
            </a>
          </div>
        </div>
      ) : mode === "upload" ? (
        /* Dropzone Component */
        <div>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            accept={
              isYouTubeSelected
                ? "video/mp4,video/quicktime,video/webm"
                : "image/*,video/mp4,video/quicktime,video/webm"
            }
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
              dragActive
                ? "border-primary bg-primary-light/40"
                : "border-slate-300 hover:border-primary/50 bg-white"
            } ${uploading ? "pointer-events-none opacity-80" : ""}`}
          >
            {uploading ? (
              <div className="space-y-3 py-2">
                <Loader2Icon className="size-8 text-primary animate-spin mx-auto" />
                <div className="text-xs font-medium text-slate-700">
                  Uploading to Cloudinary… {progress}%
                </div>
                <div className="w-48 bg-slate-100 rounded-full h-1.5 mx-auto overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all duration-300 rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  <UploadCloudIcon className="size-5" />
                </div>
                <div className="text-xs font-semibold text-slate-700">
                  Click to upload or drag & drop
                </div>
                <p className="text-[11px] text-slate-400">
                  {isYouTubeSelected
                    ? "MP4, MOV, or WEBM video (up to 100MB)"
                    : "Images (JPG, PNG, WEBP, GIF up to 10MB) or Videos (MP4, MOV up to 100MB)"}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Fallback: Direct URL input */
        <div className="space-y-2">
          <input
            type="text"
            value={mediaUrl}
            onChange={(e) => {
              const val = e.target.value;
              setMediaUrl(val);
              if (/\.(mp4|mov|webm|avi|m4v)(\?.*)?$/i.test(val)) {
                setMediaType("video");
              }
            }}
            placeholder={
              isYouTubeSelected
                ? "Public video URL (Required for YouTube, e.g. https://.../video.mp4)"
                : platforms.includes("instagram")
                ? "Public image or video URL (Required for Instagram)"
                : "Optional image or video URL (LinkedIn, Facebook)"
            }
            className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <p className="text-[11px] text-slate-400">
            Paste a direct URL from Cloudinary, S3, or any public HTTPS media host.
          </p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-red-50 text-red-600 text-xs border border-red-200">
          <AlertCircleIcon className="size-4 shrink-0" />
          <span className="flex-1">{error}</span>
          {mode === "upload" && (
            <button
              type="button"
              onClick={() => {
                setMode("url");
                setError("");
              }}
              className="underline font-semibold ml-1 shrink-0 hover:text-red-800"
            >
              Paste URL instead
            </button>
          )}
        </div>
      )}

      {/* Per-platform requirements breakdown */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
        <span className="text-slate-400 font-medium mr-1">Platform requirements:</span>
        {platforms.length === 0 ? (
          <span className="text-slate-400">Select at least one platform below</span>
        ) : (
          platforms.map((pid) => {
            const isReq = pid === "instagram" || pid === "youtube";
            const reqText =
              pid === "youtube"
                ? "Video required"
                : pid === "instagram"
                ? "Media required"
                : "Optional (image/video)";
            return (
              <span
                key={pid}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium ${
                  isReq
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-white text-slate-600 border border-line"
                }`}
              >
                <span className="capitalize font-semibold">{pid}:</span>
                <span>{reqText}</span>
              </span>
            );
          })
        )}
      </div>
    </div>
  );
}
