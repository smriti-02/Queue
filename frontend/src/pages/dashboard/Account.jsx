import { useEffect, useState } from "react";
import {
  PlusIcon,
  Trash2Icon,
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  RefreshCwIcon,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { PLATFORMS } from "../../assets/assets";

function getExpiryInfo(account) {
  if (!account) return null;

  if (account.status === "expired") {
    return { status: "expired", label: "Token expired — reconnect now", variant: "red" };
  }

  // YouTube has offline refresh token support with automated proactive refresh
  if (account.platform === "youtube") {
    return { status: "valid", label: "Auto-refresh active (10m buffer)", variant: "green" };
  }

  if (!account.tokenExpiresAt) {
    return { status: "valid", label: "Active", variant: "green" };
  }

  const now = new Date();
  const expiresAt = new Date(account.tokenExpiresAt);
  const diffMs = expiresAt - now;

  if (diffMs <= 0) {
    return { status: "expired", label: "Token expired — reconnect now", variant: "red" };
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 7) {
    return {
      status: "expiring_soon",
      label: `Expires in ${diffDays} day${diffDays === 1 ? "" : "s"} — reconnect soon`,
      variant: "amber",
    };
  }

  return {
    status: "valid",
    label: `Active (expires in ${diffDays} days)`,
    variant: "green",
  };
}

export default function Account() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  
  const [pageSelection, setPageSelection] = useState(null); // { token, pages: [] }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
        setErrorMsg("OAuth Error: " + params.get("error"));
        window.history.replaceState({}, "", "/dashboard/account");
    }
    if (params.get("success")) {
        setSuccessMsg("Account successfully connected!");
        window.history.replaceState({}, "", "/dashboard/account");
    }
    if (params.get("selectId")) {
        const selectId = params.get("selectId");
        api.get(`/auth/pending-pages/${selectId}`)
           .then(res => {
               setPageSelection({ id: selectId, pages: res.data.pages });
           })
           .catch(() => {
               setErrorMsg("Invalid or expired page selection session.");
           });
        window.history.replaceState({}, "", "/dashboard/account");
    }
  }, []);

  async function confirmPage(pageId) {
    if (!pageSelection) return;
    try {
        await api.post("/auth/confirm-page", { selectId: pageSelection.id, pageId });
        setPageSelection(null);
        setSuccessMsg("Page successfully connected!");
        loadAccounts();
    } catch (err) {
        setErrorMsg(err.response?.data?.message || "Failed to confirm page");
        setPageSelection(null);
    }
  }

  function loadAccounts() {
    setLoading(true);
    api
      .get("/accounts")
      .then((res) => setAccounts(res.data.accounts))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function connect(platform) {

    // Real OAuth flow
    setConnecting(platform);
    try {
      const res = await api.get(`/auth/${platform}/start`);
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      setErrorMsg("Failed to start OAuth flow");
      setConnecting(null);
    }
  }

  async function disconnect(id) {
    await api.delete(`/accounts/${id}`);
    loadAccounts();
  }

  return (
    <div>
      <h1 className="font-serif text-3xl text-slate-900">Account</h1>
      <p className="text-slate-500 mt-1.5">
        Manage your profile and connected social accounts.
      </p>

      {errorMsg && (
        <div className="mt-4 p-4 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="mt-4 p-4 rounded-xl bg-green-50 text-green-700 text-sm border border-green-100">
          {successMsg}
        </div>
      )}

      {pageSelection && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6">
          <h2 className="font-serif text-xl text-slate-900 mb-4">Select a Facebook Page</h2>
          <p className="text-sm text-slate-500 mb-4">We found multiple pages. Which one would you like to connect?</p>
          <div className="space-y-2">
            {pageSelection.pages.map(page => (
              <button 
                key={page.id} 
                onClick={() => confirmPage(page.id)}
                className="w-full text-left px-4 py-3 rounded-xl border border-line hover:border-primary/40 hover:bg-slate-50 transition-colors flex items-center justify-between"
              >
                <span className="font-medium text-slate-800">{page.name}</span>
                <span className="text-xs text-slate-400 font-mono">ID: {page.id}</span>
              </button>
            ))}
          </div>
          <button 
            onClick={() => setPageSelection(null)}
            className="mt-4 text-sm text-slate-500 hover:text-slate-800"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white p-6 mt-8 flex items-center gap-4">
        <div className="size-14 rounded-full bg-primary-light flex items-center justify-center text-primary font-mono text-lg font-semibold">
          {(user?.name || "U").slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div className="font-medium text-slate-900">{user?.name}</div>
          <div className="text-sm text-slate-400">{user?.email}</div>
          <div className="text-xs text-primary font-medium mt-1 capitalize">
            {user?.plan || "starter"} plan
          </div>
        </div>
      </div>

      <h2 className="font-serif text-lg text-slate-900 mt-8 mb-4">
        Connected accounts
      </h2>

      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {PLATFORMS.map((p) => {
            const existing = accounts.find((a) => a.platform === p.id);
            const expiry = existing ? getExpiryInfo(existing) : null;
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  existing && expiry?.variant === "red"
                    ? "border-red-200 bg-red-50/20"
                    : existing && expiry?.variant === "amber"
                    ? "border-amber-200 bg-amber-50/20"
                    : "border-line bg-white"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="size-10 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0 mt-0.5">
                    <p.icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-slate-800">
                        {p.name}
                      </span>
                      {expiry && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            expiry.variant === "red"
                              ? "bg-red-50 text-red-600 border-red-200"
                              : expiry.variant === "amber"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-100"
                          }`}
                        >
                          {expiry.variant === "red" && <AlertCircleIcon className="size-3 shrink-0" />}
                          {expiry.variant === "amber" && <AlertTriangleIcon className="size-3 shrink-0" />}
                          {expiry.variant === "green" && <CheckCircle2Icon className="size-3 shrink-0" />}
                          {expiry.label}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-1">
                      {existing
                        ? `Connected as @${existing.handle || existing.displayName}`
                        : p.description}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {existing ? (
                      <>
                        {(expiry?.variant === "red" || expiry?.variant === "amber") && (
                          <button
                            onClick={() => connect(p.id)}
                            disabled={connecting === p.id}
                            title="Reconnect account"
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 transition-colors flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <RefreshCwIcon className={`size-3.5 ${connecting === p.id ? "animate-spin" : ""}`} />
                            Reconnect
                          </button>
                        )}
                        <button
                          onClick={() => disconnect(existing._id)}
                          title="Disconnect"
                          className="p-2 rounded-lg border border-line text-slate-400 hover:text-red-500 hover:border-red-200 shrink-0"
                        >
                          <Trash2Icon className="size-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => connect(p.id)}
                        disabled={connecting === p.id}
                        title="Connect"
                        className="p-2 rounded-lg border border-line text-slate-500 hover:text-primary hover:border-primary/40 shrink-0 disabled:opacity-60"
                      >
                        <PlusIcon className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-slate-400 mt-6">
        Connecting here registers the account against your Queue profile. YouTube tokens
        auto-refresh proactively in the background with a 10-minute buffer. LinkedIn, Facebook,
        and Instagram use 60-day tokens without silent refresh; proactive expiry warnings above
        will prompt you to reconnect before expiration so scheduled publishing is never interrupted.
      </p>
    </div>
  );
}
