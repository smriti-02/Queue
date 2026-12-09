import axios from "axios";
import { decrypt, encrypt } from "../../utils/encryption.js";
import Post from "../../models/Post.js";
import Account from "../../models/Account.js";

// YouTube Data API v3 upload cost is 1600 quota units per video.
// Default GCP project quota is 10,000 units per day.
// Practical daily limit across all users is roughly 6 videos per day.
export async function publishToYouTube(account, post) {
    const hasCredentials = process.env.YOUTUBE_CLIENT_ID && account.accessToken;

    if (!hasCredentials) {
        return { remotePostId: `sim_yt_${Date.now()}`, simulated: true };
    }

    // 1. Quota guard check
    const limit = parseInt(process.env.YOUTUBE_DAILY_UPLOAD_LIMIT || "6", 10);
    
    // Get start and end of the current UTC day
    const now = new Date();
    const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const todayPublishes = await Post.countDocuments({
        "results.platform": "youtube",
        "results.status": "published",
        "results.publishedAt": { $gte: startOfDay, $lt: endOfDay }
    });

    if (todayPublishes >= limit) {
        throw new Error("Daily YouTube upload limit reached, try again tomorrow");
    }

    if (!post.videoUrl) {
        throw new Error("YouTube requires a videoUrl");
    }

    let accessToken = decrypt(account.accessToken);

    // Helper to proactively refresh token if expired or expiring within 10 minutes
    const BUFFER_MS = 10 * 60 * 1000; // 10 minutes buffer
    const refreshIfNeeded = async () => {
        const isExpiringSoon = account.tokenExpiresAt && (new Date(account.tokenExpiresAt).getTime() - Date.now() < BUFFER_MS);
        if (isExpiringSoon || !account.accessToken) {
            if (!account.refreshToken) {
                account.status = "expired";
                await Account.findByIdAndUpdate(account._id, { status: "expired" });
                throw new Error("Token expired for youtube, please reconnect your account in Account Settings");
            }
            try {
                const refresh = decrypt(account.refreshToken);
                const tokenRes = await axios.post("https://oauth2.googleapis.com/token", new URLSearchParams({
                    client_id: process.env.YOUTUBE_CLIENT_ID,
                    client_secret: process.env.YOUTUBE_CLIENT_SECRET,
                    refresh_token: refresh,
                    grant_type: "refresh_token"
                }), { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
                
                accessToken = tokenRes.data.access_token;
                account.accessToken = encrypt(accessToken);
                account.tokenExpiresAt = new Date(Date.now() + tokenRes.data.expires_in * 1000);
                await Account.findByIdAndUpdate(account._id, {
                    accessToken: account.accessToken,
                    tokenExpiresAt: account.tokenExpiresAt,
                    status: "connected"
                });
            } catch (refErr) {
                account.status = "expired";
                await Account.findByIdAndUpdate(account._id, { status: "expired" });
                throw new Error("Token expired for youtube, please reconnect your account in Account Settings");
            }
        }
    };

    await refreshIfNeeded();

    try {
        const title = post.title?.trim() || (post.content.substring(0, 97) + "...");
        
        // Step 1: Initialize resumable upload session
        const initRes = await axios.post(
            "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
            {
                snippet: { title, description: post.content },
                status: { privacyStatus: "public", selfDeclaredMadeForKids: false }
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                    "X-Upload-Content-Type": "video/*"
                }
            }
        );

        const uploadUrl = initRes.headers.location;
        if (!uploadUrl) throw new Error("Failed to get YouTube upload URL");

        // Step 2: Download video as stream and upload
        const videoRes = await axios.get(post.videoUrl, { responseType: "stream" });
        const contentLength = videoRes.headers["content-length"];
        if (!contentLength) {
            throw new Error("Could not determine the video's file size from that URL. Please use a direct file link from a host that returns a Content-Length header (e.g. Cloudinary, S3, or a direct .mp4 link) rather than a streaming or redirect URL.");
        }
        
        const uploadHeaders = {
            "Content-Type": "video/*",
            "Content-Length": contentLength
        };

        const uploadRes = await axios.put(uploadUrl, videoRes.data, {
            headers: uploadHeaders,
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        return { remotePostId: uploadRes.data.id, simulated: false };
    } catch (err) {
        if (err.response?.status === 401) {
            throw new Error("YouTube Error: Unauthorized. Please reconnect your account.");
        }
        const errorMsg = err.response?.data?.error?.message || err.message;
        if (errorMsg.toLowerCase().includes("quota")) {
            throw new Error("Daily YouTube upload limit reached, try again tomorrow");
        }
        throw new Error(`YouTube Error: ${errorMsg}`);
    }
}
