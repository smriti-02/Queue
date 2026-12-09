import axios from "axios";
import { decrypt } from "../../utils/encryption.js";

// Real integration: Instagram Graph API - a two-step process:
// 1) POST /{ig-user-id}/media with image_url + caption to create a container
// 2) POST /{ig-user-id}/media_publish with the returned creation_id
// Requires the account's Facebook Page-linked access token.
export async function publishToInstagram(account, post) {
    const hasCredentials = process.env.INSTAGRAM_CLIENT_ID && account.accessToken;

    if (!hasCredentials) {
        return { remotePostId: `sim_ig_${Date.now()}`, simulated: true };
    }

    if (!post.mediaUrls || post.mediaUrls.length === 0) {
        throw new Error("Instagram Error: You must include at least one image/video URL to post on Instagram.");
    }

    try {
        const token = decrypt(account.accessToken);
        const igUserId = account.handle;
        
        // 1. Create container
        const container = await axios.post(
            `https://graph.facebook.com/v19.0/${igUserId}/media`,
            { image_url: post.mediaUrls[0], caption: post.content, access_token: token }
        );
        
        // 2. Publish container
        const published = await axios.post(
            `https://graph.facebook.com/v19.0/${igUserId}/media_publish`,
            { creation_id: container.data.id, access_token: token }
        );
        
        return { remotePostId: published.data.id, simulated: false };
    } catch (err) {
        const errorMsg = err.response?.data?.error?.message || err.message;
        throw new Error(`Instagram Error: ${errorMsg}`);
    }
}
