import axios from "axios";
import { decrypt } from "../../utils/encryption.js";

// Real integration: POST https://graph.facebook.com/{page-id}/feed
// with the Page access token.
export async function publishToFacebook(account, post) {
    const hasCredentials = process.env.FACEBOOK_APP_ID && account.accessToken;

    if (!hasCredentials) {
        return { remotePostId: `sim_fb_${Date.now()}`, simulated: true };
    }

    try {
        const token = decrypt(account.accessToken);
        const mediaUrl = post.mediaUrls?.[0] || post.videoUrl;
        let res;

        if (mediaUrl) {
            const isVideo = (post.videoUrl && post.videoUrl === mediaUrl) || /\.(mp4|mov|avi|webm)(\?.*)?$/i.test(mediaUrl);
            if (isVideo) {
                res = await axios.post(
                    `https://graph.facebook.com/v19.0/${account.handle}/videos`,
                    { file_url: mediaUrl, description: post.content, access_token: token }
                );
            } else {
                res = await axios.post(
                    `https://graph.facebook.com/v19.0/${account.handle}/photos`,
                    { url: mediaUrl, caption: post.content, access_token: token }
                );
            }
        } else {
            res = await axios.post(
                `https://graph.facebook.com/v19.0/${account.handle}/feed`,
                { message: post.content, access_token: token }
            );
        }
        return { remotePostId: res.data.id, simulated: false };
    } catch (err) {
        const errorMsg = err.response?.data?.error?.message || err.message;
        throw new Error(`Facebook Error: ${errorMsg}`);
    }
}
