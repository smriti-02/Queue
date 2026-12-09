import axios from "axios";
import { decrypt } from "../../utils/encryption.js";

// Real integration: POST https://api.linkedin.com/v2/ugcPosts with the
// account's OAuth2 access token (w_member_social scope).
export async function publishToLinkedIn(account, post) {
    const hasCredentials = process.env.LINKEDIN_CLIENT_ID && account.accessToken;

    if (!hasCredentials) {
        return { remotePostId: `sim_li_${Date.now()}`, simulated: true };
    }

    try {
        const token = decrypt(account.accessToken);
        const mediaUrl = post.mediaUrls?.[0] || post.videoUrl;
        const shareContent = {
            shareCommentary: { text: post.content },
            shareMediaCategory: mediaUrl ? "ARTICLE" : "NONE",
        };

        if (mediaUrl) {
            shareContent.media = [
                {
                    status: "READY",
                    originalUrl: mediaUrl,
                    title: { text: post.title || post.content.substring(0, 60) },
                },
            ];
        }

        const res = await axios.post(
            "https://api.linkedin.com/v2/ugcPosts",
            {
                author: `urn:li:person:${account.handle}`,
                lifecycleState: "PUBLISHED",
                specificContent: {
                    "com.linkedin.ugc.ShareContent": shareContent,
                },
                visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
            },
            { headers: { Authorization: `Bearer ${token}`, "X-Restli-Protocol-Version": "2.0.0" } }
        );
        return { remotePostId: res.headers["x-restli-id"], simulated: false };
    } catch (err) {
        const errorMsg = err.response?.data?.message || err.message;
        throw new Error(`LinkedIn Error: ${errorMsg}`);
    }
}
