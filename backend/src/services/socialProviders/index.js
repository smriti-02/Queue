
import { publishToInstagram } from "./instagram.js";
import { publishToLinkedIn } from "./linkedin.js";
import { publishToFacebook } from "./facebook.js";
import { publishToYouTube } from "./youtube.js";

const providers = {
    instagram: publishToInstagram,
    linkedin: publishToLinkedIn,
    facebook: publishToFacebook,
    youtube: publishToYouTube,
};

// Publishes a post to a single connected account. Each provider module
// checks for real API credentials in env vars and falls back to a
// simulated success so the app works end-to-end before you wire up keys.
export async function publishToPlatform(platform, account, post) {
    const publish = providers[platform];
    if (!publish) {
        throw new Error(`Unsupported platform: ${platform}`);
    }
    return publish(account, post);
}
