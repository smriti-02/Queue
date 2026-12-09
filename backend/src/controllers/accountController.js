import Account from "../models/Account.js";

// GET /api/accounts
export async function getAccounts(req, res, next) {
    try {
        const accounts = await Account.find({ user: req.user._id }).sort({ createdAt: -1 });

        // Proactively flag any expired tokens for platforms without silent refresh
        const now = new Date();
        for (const acc of accounts) {
            if (acc.platform !== "youtube" && acc.tokenExpiresAt && acc.tokenExpiresAt < now && acc.status !== "expired") {
                acc.status = "expired";
                await Account.findByIdAndUpdate(acc._id, { status: "expired" });
            }
        }

        res.json({ accounts });
    } catch (err) {
        next(err);
    }
}

// POST /api/accounts/connect  { platform, displayName, handle }
// In production this is replaced by an OAuth redirect + callback per
// platform (see src/services/socialProviders). For now it registers the
// account directly so the rest of the app has real data to work with.
export async function connectAccount(req, res, next) {
    try {
        const { platform, displayName, handle, avatarUrl, tokenExpiresAt } = req.body;
        if (!platform || !displayName) {
            return res.status(400).json({ message: "platform and displayName are required" });
        }

        const defaultExpiry = platform === "youtube"
            ? new Date(Date.now() + 3600 * 1000) // 1 hour for YouTube
            : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days for LinkedIn/Facebook/Instagram

        const account = await Account.create({
            user: req.user._id,
            platform,
            displayName,
            handle: handle || "",
            avatarUrl: avatarUrl || "",
            tokenExpiresAt: tokenExpiresAt ? new Date(tokenExpiresAt) : defaultExpiry,
            status: "connected",
        });

        res.status(201).json({ account });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: "This account is already connected" });
        }
        next(err);
    }
}

// DELETE /api/accounts/:id
export async function disconnectAccount(req, res, next) {
    try {
        const account = await Account.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!account) return res.status(404).json({ message: "Account not found" });
        res.json({ message: "Account disconnected" });
    } catch (err) {
        next(err);
    }
}
