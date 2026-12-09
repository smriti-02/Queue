import axios from "axios";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Account from "../models/Account.js";
import { encrypt } from "../utils/encryption.js";

// In-memory Map for temporary page selection data. 
// I chose an in-memory Map because this is a single-instance Node.js backend. 
// If you decide to horizontally scale this app later, you should move this state to a short-lived MongoDB collection or Redis.
const pageSelections = new Map();

function sweepExpiredSelections() {
    const now = Date.now();
    for (const [key, value] of pageSelections.entries()) {
        if (value.expiresAt < now) {
            pageSelections.delete(key);
        }
    }
}

async function buildAccountData(platform, page) {
    const defaultExpiry = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    if (platform === "facebook") {
        return {
            platform,
            displayName: page.name,
            handle: page.id,
            accessToken: page.access_token,
            tokenExpiresAt: defaultExpiry,
        };
    } else if (platform === "instagram") {
        const igRes = await axios.get(`https://graph.facebook.com/v19.0/${page.id}?fields=instagram_business_account&access_token=${page.access_token}`);
        const igAccount = igRes.data.instagram_business_account;
        
        if (!igAccount) {
            throw new Error("No IG business account linked to this page");
        }
        
        return {
            platform,
            displayName: page.name + " (IG)",
            handle: igAccount.id,
            accessToken: page.access_token,
            tokenExpiresAt: defaultExpiry,
        };
    }
    throw new Error("Unsupported platform");
}

const REDIRECT_URLS = {
    linkedin: "http://localhost:5000/api/auth/linkedin/callback",
    facebook: "http://localhost:5000/api/auth/facebook/callback",
    instagram: "http://localhost:5000/api/auth/instagram/callback",
    youtube: "http://localhost:5000/api/auth/youtube/callback",
};

export async function oauthStart(req, res, next) {
    const { platform } = req.params;
    const state = jwt.sign({ userId: req.user._id, platform }, process.env.JWT_SECRET, { expiresIn: "15m" });

    let url = "";
    if (platform === "linkedin") {
        const params = new URLSearchParams({
            response_type: "code",
            client_id: process.env.LINKEDIN_CLIENT_ID,
            redirect_uri: REDIRECT_URLS.linkedin,
            scope: "w_member_social openid profile",
            state,
        });
        url = `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
    } else if (platform === "facebook") {
        const params = new URLSearchParams({
            client_id: process.env.FACEBOOK_APP_ID,
            redirect_uri: REDIRECT_URLS.facebook,
            scope: "pages_manage_posts,pages_show_list,pages_read_engagement",
            state,
        });
        url = `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
    } else if (platform === "instagram") {
        const params = new URLSearchParams({
            client_id: process.env.FACEBOOK_APP_ID, // Instagram uses Facebook Login
            redirect_uri: REDIRECT_URLS.instagram,
            scope: "pages_manage_posts,pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish",
            state,
        });
        url = `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
    } else if (platform === "youtube") {
        const params = new URLSearchParams({
            client_id: process.env.YOUTUBE_CLIENT_ID,
            redirect_uri: REDIRECT_URLS.youtube,
            response_type: "code",
            scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/userinfo.profile",
            access_type: "offline",
            prompt: "consent",
            state,
        });
        url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    } else {
        return res.status(400).json({ message: "Unsupported platform for OAuth" });
    }

    res.json({ url });
}

export async function oauthCallback(req, res, next) {
    const { platform } = req.params;
    const { code, state, error } = req.query;

    if (error) {
        return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=${error}`);
    }

    let payload;
    try {
        payload = jwt.verify(state, process.env.JWT_SECRET);
    } catch (err) {
        return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=invalid_state`);
    }

    if (payload.platform !== platform) {
        return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=platform_mismatch`);
    }

    try {
        let accountData = {};

        if (platform === "linkedin") {
            const tokenRes = await axios.post(
                "https://www.linkedin.com/oauth/v2/accessToken",
                new URLSearchParams({
                    grant_type: "authorization_code",
                    code,
                    client_id: process.env.LINKEDIN_CLIENT_ID,
                    client_secret: process.env.LINKEDIN_CLIENT_SECRET,
                    redirect_uri: REDIRECT_URLS.linkedin,
                }),
                { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
            );

            const accessToken = tokenRes.data.access_token;
            const expiresIn = tokenRes.data.expires_in;

            const profileRes = await axios.get("https://api.linkedin.com/v2/userinfo", {
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            accountData = {
                platform,
                displayName: profileRes.data.name,
                handle: profileRes.data.sub,
                avatarUrl: profileRes.data.picture || "",
                accessToken,
                tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
            };
        } else if (platform === "youtube") {
            const tokenRes = await axios.post("https://oauth2.googleapis.com/token", new URLSearchParams({
                code,
                client_id: process.env.YOUTUBE_CLIENT_ID,
                client_secret: process.env.YOUTUBE_CLIENT_SECRET,
                redirect_uri: REDIRECT_URLS.youtube,
                grant_type: "authorization_code"
            }), { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
            
            const accessToken = tokenRes.data.access_token;
            const refreshToken = tokenRes.data.refresh_token;
            const expiresIn = tokenRes.data.expires_in;
            
            const profileRes = await axios.get("https://www.googleapis.com/oauth2/v1/userinfo?alt=json", {
                headers: { Authorization: `Bearer ${accessToken}` }
            });
            
            accountData = {
                platform,
                displayName: profileRes.data.name || "YouTube Channel",
                handle: profileRes.data.id,
                avatarUrl: profileRes.data.picture || "",
                accessToken,
                tokenExpiresAt: new Date(Date.now() + expiresIn * 1000)
            };
            if (refreshToken) accountData.refreshToken = refreshToken;
        } else if (platform === "facebook" || platform === "instagram") {
            const tokenRes = await axios.get("https://graph.facebook.com/v19.0/oauth/access_token", {
                params: {
                    client_id: process.env.FACEBOOK_APP_ID,
                    client_secret: process.env.FACEBOOK_APP_SECRET,
                    redirect_uri: REDIRECT_URLS[platform],
                    code,
                },
            });

            const userToken = tokenRes.data.access_token;

            // Get the user's pages
            const pagesRes = await axios.get("https://graph.facebook.com/v19.0/me/accounts", {
                params: { access_token: userToken },
            });

            if (!pagesRes.data.data || pagesRes.data.data.length === 0) {
                return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=no_pages_found`);
            }

            if (pagesRes.data.data.length > 1) {
                // If more than one page, we need the user to select one.
                const pages = pagesRes.data.data.map(p => ({
                    id: p.id,
                    name: p.name,
                    access_token: p.access_token,
                }));
                const selectId = crypto.randomUUID();
                pageSelections.set(selectId, {
                    userId: payload.userId.toString(),
                    platform,
                    pages,
                    expiresAt: Date.now() + 15 * 60 * 1000,
                });
                return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?selectId=${selectId}`);
            }

            // Only one page, use it directly
            const page = pagesRes.data.data[0];
            return await finalizeFacebookOrInstagram(page, platform, payload.userId, res);
        }

        async function finalizeFacebookOrInstagram(page, platform, userId, res) {
            try {
                const accountData = await buildAccountData(platform, page);

                await Account.findOneAndUpdate(
                    { user: userId, platform, handle: accountData.handle },
                    {
                        user: userId,
                        ...accountData,
                        accessToken: encrypt(accountData.accessToken),
                        status: "connected",
                    },
                    { upsert: true, new: true }
                );

                res.redirect(`${process.env.CLIENT_URL}/dashboard/account?success=1`);
            } catch (error) {
                if (error.message === "No IG business account linked to this page") {
                    return res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=no_ig_account_linked`);
                }
                console.error("Finalize Error:", error.response?.data || error.message);
                res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=oauth_failed`);
            }
        }
        
        // This is for LinkedIn and YouTube, which already completed and need to skip the function below
        if (platform === "linkedin" || platform === "youtube") {
            const updateData = {
                user: payload.userId,
                ...accountData,
                accessToken: encrypt(accountData.accessToken),
                status: "connected",
            };
            if (accountData.refreshToken) {
                updateData.refreshToken = encrypt(accountData.refreshToken);
            }

            await Account.findOneAndUpdate(
                { user: payload.userId, platform, handle: accountData.handle },
                updateData,
                { upsert: true, new: true }
            );
            res.redirect(`${process.env.CLIENT_URL}/dashboard/account?success=1`);
        }
    } catch (error) {
        console.error("OAuth Error:", error.response?.data || error.message);
        res.redirect(`${process.env.CLIENT_URL}/dashboard/account?error=oauth_failed`);
    }
}

export async function getPendingPages(req, res, next) {
    sweepExpiredSelections();
    try {
        const { selectId } = req.params;
        const selection = pageSelections.get(selectId);
        
        if (!selection || selection.expiresAt < Date.now()) {
            if (selection) pageSelections.delete(selectId);
            return res.status(404).json({ message: "Session expired or invalid" });
        }
        
        if (selection.userId !== req.user._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        
        // NEVER send the access_token back to the client!
        const safePages = selection.pages.map(p => ({ id: p.id, name: p.name }));
        res.json({ pages: safePages });
    } catch (err) {
        next(err);
    }
}

export async function confirmPage(req, res, next) {
    sweepExpiredSelections();
    try {
        const { selectId, pageId } = req.body;
        if (!selectId || !pageId) {
            return res.status(400).json({ message: "selectId and pageId are required" });
        }
        
        const selection = pageSelections.get(selectId);
        if (!selection || selection.expiresAt < Date.now()) {
            if (selection) pageSelections.delete(selectId);
            return res.status(400).json({ message: "Page selection session expired or invalid" });
        }
        
        if (selection.userId !== req.user._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        
        const page = selection.pages.find(p => p.id === pageId);
        if (!page) return res.status(400).json({ message: "Invalid page selected" });

        let accountData;
        try {
            accountData = await buildAccountData(selection.platform, page);
        } catch (err) {
            return res.status(400).json({ message: err.message });
        }

        await Account.findOneAndUpdate(
            { user: selection.userId, platform: selection.platform, handle: accountData.handle },
            {
                user: selection.userId,
                ...accountData,
                accessToken: encrypt(accountData.accessToken),
                status: "connected",
            },
            { upsert: true, new: true }
        );

        // Clean up the temporary selection data
        pageSelections.delete(selectId);

        res.json({ success: true });
    } catch (err) {
        next(err);
    }
}
