import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  EyeIcon,
  HeartIcon,
  MessageCircleIcon,
  Share2Icon,
} from "lucide-react";
import { api } from "../../lib/api";

const PLATFORM_LABELS = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  facebook: "Facebook",
};

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/analytics/overview")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  const chartData = data
    ? Object.entries(data.postsByPlatform).map(([platform, count]) => ({
        platform: PLATFORM_LABELS[platform] || platform,
        posts: count,
      }))
    : [];

  const engagementCards = [
    {
      label: "Impressions",
      value: data?.engagement.impressions ?? 0,
      icon: EyeIcon,
    },
    { label: "Likes", value: data?.engagement.likes ?? 0, icon: HeartIcon },
    {
      label: "Comments",
      value: data?.engagement.comments ?? 0,
      icon: MessageCircleIcon,
    },
    { label: "Shares", value: data?.engagement.shares ?? 0, icon: Share2Icon },
  ];

  return (
    <div>
      <h1 className="font-serif text-3xl text-slate-900">Analytics</h1>
      <p className="text-slate-500 mt-1.5">
        How your published posts are performing.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        {engagementCards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-line bg-white p-5"
          >
            <div className="size-9 rounded-full bg-accent-light flex items-center justify-center text-accent-dark mb-3">
              <c.icon className="size-4.5" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? "—" : c.value.toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-white p-6 mt-6">
        <h2 className="font-serif text-lg text-slate-900 mb-1">
          Published posts by platform
        </h2>
        <p className="text-xs text-slate-400 mb-4">
          Live counts pulled from your account.
        </p>

        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : chartData.length === 0 ? (
          <p className="text-sm text-slate-400">
            No published posts yet — publish something to see it here.
          </p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e7e3d8"
                  vertical={false}
                />
                <XAxis
                  dataKey="platform"
                  tick={{ fontSize: 12, fill: "#8a8778" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#8a8778" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#eceefc" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e7e3d8",
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="posts" fill="#3548e0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 mt-4">
        Note: engagement metrics (impressions/likes/comments/shares) populate
        once your connected accounts' insights APIs are wired up — see{" "}
        <code className="font-mono">backend/src/services/socialProviders</code>.
      </p>
    </div>
  );
}
