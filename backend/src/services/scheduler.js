import cron from "node-cron";
import Post from "../models/Post.js";
import { publishPostNow } from "../controllers/postController.js";

// Runs every minute, publishes any scheduled post whose time has arrived.
export function startScheduler() {
    cron.schedule("* * * * *", async () => {
        try {
            const due = await Post.find({ status: "scheduled", scheduledAt: { $lte: new Date() } });
            for (const post of due) {
                await publishPostNow(post);
                console.log(`[scheduler] published post ${post._id}`);
            }
        } catch (err) {
            console.error("[scheduler] error:", err.message);
        }
    });
    console.log("[scheduler] started - checking for due posts every minute");
}
