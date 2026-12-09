import Post from "../models/Post.js";
import Account from "../models/Account.js";
import { publishToPlatform } from "../services/socialProviders/index.js";

// GET /api/posts?status=scheduled|published|draft
export async function getPosts(req, res, next) {
    try {
        const filter = { user: req.user._id };
        if (req.query.status) {
            const allowed = ["draft", "scheduled", "published", "failed"];
            const requested = req.query.status.split(",");
            const valid = requested.filter(s => allowed.includes(s));
            if (valid.length > 0) {
                filter.status = { $in: valid };
            }
        }

        const sortOrder = req.query.status === "scheduled" ? { scheduledAt: 1 } : { createdAt: -1 };

        const posts = await Post.find(filter).sort(sortOrder);
        res.json({ posts });
    } catch (err) {
        next(err);
    }
}

// POST /api/posts  { content, mediaUrls, platforms, scheduledAt }
// If scheduledAt is omitted or in the past, the post publishes immediately.
export async function createPost(req, res, next) {
    try {
        const { content, mediaUrls = [], platforms = [], scheduledAt, aiGenerated = false, title = "", videoUrl = "" } = req.body;

        if (!content || !platforms.length) {
            return res.status(400).json({ message: "content and at least one platform are required" });
        }

        if (platforms.includes("linkedin") && content.length > 3000) {
            return res.status(400).json({ message: "LinkedIn posts cannot exceed 3000 characters." });
        }

        let normalizedMediaUrls = Array.isArray(mediaUrls) ? mediaUrls.filter(Boolean) : (mediaUrls ? [mediaUrls] : []);
        let normalizedVideoUrl = videoUrl ? videoUrl.trim() : "";

        // If videoUrl provided, ensure it's in mediaUrls
        if (normalizedVideoUrl && !normalizedMediaUrls.includes(normalizedVideoUrl)) {
            normalizedMediaUrls.push(normalizedVideoUrl);
        }
        // If youtube selected, use mediaUrls[0] as videoUrl if videoUrl wasn't explicitly set
        if (platforms.includes("youtube") && !normalizedVideoUrl && normalizedMediaUrls.length > 0) {
            normalizedVideoUrl = normalizedMediaUrls[0];
        }

        if (platforms.includes("instagram") && normalizedMediaUrls.length === 0) {
            return res.status(400).json({ message: "Instagram requires an image or video URL." });
        }
        if (platforms.includes("youtube") && (!normalizedVideoUrl || !title.trim())) {
            return res.status(400).json({ message: "YouTube requires both a title and a video URL." });
        }

        const isFuture = scheduledAt && new Date(scheduledAt) > new Date();

        const post = await Post.create({
            user: req.user._id,
            content,
            mediaUrls: normalizedMediaUrls,
            title: title.trim(),
            videoUrl: normalizedVideoUrl,
            platforms,
            aiGenerated,
            scheduledAt: scheduledAt || null,
            status: isFuture ? "scheduled" : "draft",
            results: platforms.map((platform) => ({ platform, status: "pending" })),
        });

        if (!isFuture) {
            await publishPostNow(post);
            if (post.status === "failed") {
                return res.status(422).json({ 
                    message: "Failed to publish post. " + post.results[0]?.error, 
                    post 
                });
            }
        }

        res.status(201).json({ post });
    } catch (err) {
        next(err);
    }
}

export async function updatePost(req, res, next) {
    try {
        const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
        if (!post) return res.status(404).json({ message: "Post not found" });
        if (post.status === "published") {
            return res.status(400).json({ message: "Cannot edit a post that has already been published" });
        }

        const { content, mediaUrls, platforms, scheduledAt, title, videoUrl } = req.body;
        
        let newMedia = mediaUrls !== undefined ? (Array.isArray(mediaUrls) ? mediaUrls.filter(Boolean) : [mediaUrls]) : post.mediaUrls;
        let newVideo = videoUrl !== undefined ? videoUrl.trim() : post.videoUrl;

        if (newVideo && !newMedia.includes(newVideo)) {
            newMedia = [...newMedia, newVideo];
        }

        if (content !== undefined || platforms !== undefined || mediaUrls !== undefined || videoUrl !== undefined || title !== undefined) {
            const checkContent = content !== undefined ? content : post.content;
            const checkPlatforms = platforms !== undefined ? platforms : post.platforms;
            const checkTitle = title !== undefined ? title.trim() : post.title;
            
            if (checkPlatforms.includes("youtube") && !newVideo && newMedia.length > 0) {
                newVideo = newMedia[0];
            }

            if (checkPlatforms.includes("linkedin") && checkContent.length > 3000) {
                return res.status(400).json({ message: "LinkedIn posts cannot exceed 3000 characters." });
            }
            if (checkPlatforms.includes("instagram") && (!newMedia || newMedia.length === 0)) {
                return res.status(400).json({ message: "Instagram requires an image or video URL." });
            }
            if (checkPlatforms.includes("youtube") && (!newVideo || !checkTitle)) {
                return res.status(400).json({ message: "YouTube requires both a title and a video URL." });
            }
        }

        if (content !== undefined) post.content = content;
        if (title !== undefined) post.title = title.trim();
        if (videoUrl !== undefined || (platforms?.includes("youtube") && newVideo)) post.videoUrl = newVideo;
        if (mediaUrls !== undefined || newMedia !== post.mediaUrls) post.mediaUrls = newMedia;
        if (platforms !== undefined) {
            post.platforms = platforms;
            post.results = platforms.map((platform) => ({ platform, status: "pending" }));
        }
        if (scheduledAt !== undefined) {
            post.scheduledAt = scheduledAt;
            post.status = new Date(scheduledAt) > new Date() ? "scheduled" : post.status;
        }

        await post.save();
        res.json({ post });
    } catch (err) {
        next(err);
    }
}

export async function deletePost(req, res, next) {
    try {
        const post = await Post.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!post) return res.status(404).json({ message: "Post not found" });
        res.json({ message: "Post deleted" });
    } catch (err) {
        next(err);
    }
}

// POST /api/posts/:id/publish-now
export async function publishNow(req, res, next) {
    try {
        const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
        if (!post) return res.status(404).json({ message: "Post not found" });

        const pendingOrFailed = post.results.filter(r => r.status !== "published").map(r => r.platform);
        if (post.status === "published" && pendingOrFailed.length === 0) {
            return res.status(400).json({ message: "Post is already fully published" });
        }

        const targetPlatforms = post.status === "published" ? pendingOrFailed : post.platforms;
        await publishPostNow(post, targetPlatforms);

        if (post.status === "failed") {
            return res.status(422).json({ 
                message: "Failed to publish post. " + post.results[0]?.error, 
                post 
            });
        }
        res.json({ post });
    } catch (err) {
        next(err);
    }
}

// Shared publish logic, also used by the scheduler (src/services/scheduler.js)
export async function publishPostNow(post, targetPlatforms = post.platforms) {
    const accounts = await Account.find({
        user: post.user,
        platform: { $in: targetPlatforms },
    }).select("+accessToken +refreshToken");

    const newResults = [...(post.results || [])];

    for (const platform of targetPlatforms) {
        const account = accounts.find((a) => a.platform === platform);
        let resultObj = newResults.find(r => r.platform === platform);
        if (!resultObj) {
            resultObj = { platform };
            newResults.push(resultObj);
        }

        try {
            if (!account || account.status === "disconnected") {
                resultObj.status = "failed";
                resultObj.error = "No connected account for this platform";
                continue;
            }

            // Proactive expiry guard: LinkedIn, Facebook, and Instagram cannot silently refresh
            const isExpired = account.status === "expired" || 
                (platform !== "youtube" && account.tokenExpiresAt && new Date(account.tokenExpiresAt) < new Date());

            if (isExpired) {
                if (account.status !== "expired") {
                    account.status = "expired";
                    await Account.findByIdAndUpdate(account._id, { status: "expired" });
                }
                resultObj.account = account._id;
                resultObj.status = "failed";
                resultObj.error = `Token expired for ${platform}, please reconnect your account in Account Settings`;
                continue;
            }

            const { remotePostId, simulated } = await publishToPlatform(platform, account, post);
            resultObj.account = account._id;
            resultObj.status = "published";
            resultObj.remotePostId = remotePostId;
            resultObj.simulated = simulated || false;
            resultObj.publishedAt = new Date();
            resultObj.error = "";
        } catch (err) {
            resultObj.account = account?._id;
            resultObj.status = "failed";
            resultObj.error = err.message;
            resultObj.simulated = false;
        }
    }

    post.results = newResults;
    const allFailed = newResults.every((r) => r.status === "failed");
    post.status = allFailed ? "failed" : "published";
    if (post.status === "published" && !post.publishedAt) {
        post.publishedAt = new Date();
    }
    await post.save();
    return post;
}
