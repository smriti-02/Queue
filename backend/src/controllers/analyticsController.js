import Post from "../models/Post.js";
import Account from "../models/Account.js";

// GET /api/analytics/overview
// Aggregates real numbers from the user's posts. Engagement fields
// (likes/comments/shares/impressions) are populated by each platform's
// webhook/insights API in production; until then they default to 0.
export async function getOverview(req, res, next) {
    try {
        const userId = req.user._id;

        const [totalPosts, scheduledCount, publishedCount, accounts, posts] = await Promise.all([
            Post.countDocuments({ user: userId }),
            Post.countDocuments({ user: userId, status: "scheduled" }),
            Post.countDocuments({ user: userId, status: "published" }),
            Account.countDocuments({ user: userId, status: "connected" }),
            Post.find({ user: userId, status: "published" }).select("analytics platforms publishedAt"),
        ]);

        const totals = posts.reduce(
            (acc, p) => {
                acc.impressions += p.analytics?.impressions || 0;
                acc.likes += p.analytics?.likes || 0;
                acc.comments += p.analytics?.comments || 0;
                acc.shares += p.analytics?.shares || 0;
                return acc;
            },
            { impressions: 0, likes: 0, comments: 0, shares: 0 }
        );

        const byPlatform = {};
        for (const p of posts) {
            for (const platform of p.platforms) {
                byPlatform[platform] = (byPlatform[platform] || 0) + 1;
            }
        }

        res.json({
            totalPosts,
            scheduledCount,
            publishedCount,
            connectedAccounts: accounts,
            engagement: totals,
            postsByPlatform: byPlatform,
        });
    } catch (err) {
        next(err);
    }
}
