import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClockIcon,
  CheckCircle2Icon,
  LinkIcon,
  SparklesIcon,
  ArrowRightIcon,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/analytics/overview"), api.get("/posts")])
      .then(([overviewRes, postsRes]) => {
        setOverview(overviewRes.data);
        setRecent(postsRes.data.posts.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    {
      label: "Scheduled",
      value: overview?.scheduledCount ?? 0,
      icon: CalendarClockIcon,
    },
    {
      label: "Published",
      value: overview?.publishedCount ?? 0,
      icon: CheckCircle2Icon,
    },
    {
      label: "Connected accounts",
      value: overview?.connectedAccounts ?? 0,
      icon: LinkIcon,
    },
    {
      label: "Total posts",
      value: overview?.totalPosts ?? 0,
      icon: SparklesIcon,
    },
  ];

  return (
    <div>
      <h1 className="font-serif text-3xl text-slate-900">
        Welcome back{user ? `, ${user.name.split(" ")[0]}` : ""} 👋
      </h1>
      <p className="text-slate-500 mt-1.5">
        Here's what's queued up across your accounts.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-line bg-white p-5"
          >
            <div className="size-9 rounded-full bg-primary-light flex items-center justify-center text-primary mb-3">
              <s.icon className="size-4.5" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? "—" : s.value}
            </div>
            <div className="text-xs text-slate-400 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mt-8">
        <div className="lg:col-span-2 rounded-2xl border border-line bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg text-slate-900">Recent posts</h2>
            <Link
              to="/dashboard/schedule"
              className="text-sm text-primary font-medium inline-flex items-center gap-1 hover:underline"
            >
              View all <ArrowRightIcon className="size-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400">Loading…</p>
          ) : recent.length === 0 ? (
            <p className="text-sm text-slate-400">
              No posts yet — schedule your first one to see it here.
            </p>
          ) : (
            <div className="space-y-3">
              {recent.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-3 py-2 border-b border-line last:border-0"
                >
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full shrink-0 ${
                      p.status === "published"
                        ? "bg-primary-light text-primary"
                        : p.status === "scheduled"
                          ? "bg-accent-light text-accent-dark"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {p.status}
                  </span>
                  <span className="text-sm text-slate-600 truncate flex-1">
                    {p.content}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    {p.platforms.join(", ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 flex flex-col gap-3">
          <h2 className="font-serif text-lg text-slate-900 mb-1">
            Quick actions
          </h2>
          <Link
            to="/dashboard/schedule"
            className="flex items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm font-medium text-slate-700 hover:border-primary/40 hover:bg-primary-light transition-colors"
          >
            Schedule a post <ArrowRightIcon className="size-3.5" />
          </Link>
          <Link
            to="/dashboard/ai-generator"
            className="flex items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm font-medium text-slate-700 hover:border-primary/40 hover:bg-primary-light transition-colors"
          >
            Generate with AI <ArrowRightIcon className="size-3.5" />
          </Link>
          <Link
            to="/dashboard/account"
            className="flex items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm font-medium text-slate-700 hover:border-primary/40 hover:bg-primary-light transition-colors"
          >
            Connect an account <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
